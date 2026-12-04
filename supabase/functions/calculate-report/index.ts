// supabase/functions/calculate-report/index.ts
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from 'https://esm.sh/@supabase/supabase-js@2/cors' // <-- AJOUT IMPORTANT

// Types pour les données reçues
interface ProductInput {
  product_id: number;
  initial_stock: number;
  added_quantity: number;
  returned_quantity: number;
}

interface MobileMoneyInput {
  operator: string;
  operation_type: string;
  amount: number;
}

Deno.serve(async (req) => {
  // 1. GESTION DU PREFLIGHT CORS (TRÈS IMPORTANT)
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { agent_id, cycle_number, date, products, mobile_money, counted_cash, transfer_cash_1, transfer_cash_2 } = await req.json()

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // --- 1. CRÉATION DU RAPPORT PRINCIPAL ---
    const { data: report, error: reportError } = await supabaseAdmin
      .from('reports')
      .insert({
        agent_id,
        cycle_number,
        date,
        counted_cash,
        transfer_cash_1,
        transfer_cash_2,
        status: 'en_attente'
      })
      .select()
      .single()

    if (reportError) throw reportError

    let theoreticalCash = 0;
    let totalProductsRevenue = 0;
    let totalMobileMoneyBonus = 0;

    // --- 2. TRAITEMENT DES PRODUITS ---
    if (products && products.length > 0) {
      const productIds = products.map((p: ProductInput) => p.product_id);
      const { data: dbProducts } = await supabaseAdmin
        .from('products')
        .select('*')
        .in('id', productIds);

      const reportLines = products.map((p: ProductInput) => {
        const dbProd = dbProducts?.find((dp: any) => dp.id === p.product_id);
        if (!dbProd) return null;

        const soldQty = (p.initial_stock + p.added_quantity) - p.returned_quantity;
        const unitBenefit = dbProd.selling_price - dbProd.purchase_price;
        const revenue = unitBenefit * soldQty;
        totalProductsRevenue += revenue;
        theoreticalCash += (dbProd.selling_price * soldQty);

        return {
          report_id: report.id,
          product_id: p.product_id,
          initial_stock: p.initial_stock,
          added_quantity: p.added_quantity,
          returned_quantity: p.returned_quantity,
          sold_quantity: soldQty,
          unit_price: dbProd.selling_price,
          total_revenue: revenue,
          variance: 0
        };
      }).filter(Boolean);

      if (reportLines.length > 0) {
        const { error: linesError } = await supabaseAdmin.from('report_lines').insert(reportLines);
        if (linesError) throw linesError;
      }
    }

    // --- 3. TRAITEMENT DU MOBILE MONEY ---
    if (mobile_money && mobile_money.length > 0) {
      const { data: scales } = await supabaseAdmin.from('bonus_scales').select('*');

      const mmOps = mobile_money.map((op: MobileMoneyInput) => {
        let calculatedBonus = 0;
        if (op.operation_type === 'cash') {
          let rate = 0.05;
          if (op.operator === 'OM') rate = 0.0425;
          calculatedBonus = op.amount * rate;
        } else {
          const scale = scales?.find((s: any) => 
            s.operator === op.operator && 
            s.operation_type === op.operation_type &&
            op.amount >= s.min_amount && 
            op.amount <= s.max_amount
          );
          if (scale) calculatedBonus = scale.bonus_amount;
        }
        totalMobileMoneyBonus += calculatedBonus;

        return {
          report_id: report.id,
          operator: op.operator,
          operation_type: op.operation_type,
          amount: op.amount,
          calculated_bonus: calculatedBonus,
          calculated_balance: 0,
          fees: 0
        };
      });

      const { error: mmError } = await supabaseAdmin.from('mobile_money_ops').insert(mmOps);
      if (mmError) throw mmError;
    }

    // --- 4. MISE À JOUR FINALE DU RAPPORT ---
    const cashVariance = theoreticalCash - counted_cash;

    const { error: updateError } = await supabaseAdmin
      .from('reports')
      .update({
        theoretical_cash: theoreticalCash,
        cash_variance: cashVariance,
        total_products_revenue: totalProductsRevenue,
        total_mobile_money_bonus: totalMobileMoneyBonus
      })
      .eq('id', report.id);

    if (updateError) throw updateError;

    // 5. RÉPONSE AVEC LES EN-TÊTES CORS
    return new Response(
      JSON.stringify({ 
        success: true, 
        report_id: report.id,
        cash_variance: cashVariance,
        products_revenue: totalProductsRevenue,
        mm_bonus: totalMobileMoneyBonus
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
    )

  } catch (error) {
    // RÉPONSE D'ERREUR AVEC LES EN-TÊTES CORS
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    })
  }
})