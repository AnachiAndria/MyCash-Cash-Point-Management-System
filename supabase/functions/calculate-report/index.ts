// supabase/functions/calculate-report/index.ts
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from 'https://esm.sh/@supabase/supabase-js@2/cors'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const body = await req.json();
    console.log("=== DONNÉES REÇUES ===");
    console.log("Payload:", JSON.stringify(body));

    const { agent_id, date, products, mobile_money, counted_cash, transfer_cash_1, transfer_cash_2, cash_breakdown } = body;

    const secretKeys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      secretKeys['default'] ?? ''
    );

    // 0. Vérifier qu'aucun rapport n'existe déjà pour aujourd'hui
    const { data: existingReport } = await supabaseAdmin
      .from('reports')
      .select('id')
      .eq('agent_id', agent_id)
      .eq('date', date)
      .maybeSingle();

    if (existingReport) {
      return new Response(
        JSON.stringify({ error: 'Un rapport a déjà été envoyé pour cette date.' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 409 }
      );
    }

    if (products && products.length > 0) {
      const productIds = products.map((p: any) => Number(p.product_id));
      const { data: dbProducts, error: prodError } = await supabaseAdmin
        .from('products')
        .select('*')
        .in('id', productIds);

      if (prodError) throw new Error(`Erreur lecture produits: ${prodError.message}`);
      if (!dbProducts || dbProducts.length === 0) {
        throw new Error(`Aucun produit trouvé pour les IDs: ${productIds}.`);
      }
    }

    // 1. Créer le rapport (avec cash_breakdown)
    const { data: report, error: reportError } = await supabaseAdmin
      .from('reports')
      .insert({
        agent_id,
        date,
        counted_cash,
        transfer_cash_1,
        transfer_cash_2,
        status: 'en_attente',
        cash_breakdown: cash_breakdown || {}
      })
      .select()
      .single();

    if (reportError) throw new Error(`Erreur création rapport: ${reportError.message}`);
    console.log("Rapport créé ID:", report.id);

    let theoreticalCash = 0;
    let totalProductsRevenue = 0;
    let totalProductsSold = 0;
    let totalMobileMoneyBonus = 0;

    // 2. Produits
    if (products && products.length > 0) {
      const productIds = products.map((p: any) => Number(p.product_id));
      const { data: dbProducts } = await supabaseAdmin
        .from('products')
        .select('*')
        .in('id', productIds);

      const reportLines = products.map((p: any) => {
        const dbProd = dbProducts?.find((dp: any) => dp.id === Number(p.product_id));
        if (!dbProd) return null;

        const soldQty = (Number(p.initial_stock) + Number(p.added_quantity)) - Number(p.returned_quantity);
        const revenue = (dbProd.selling_price - dbProd.purchase_price) * soldQty;

        totalProductsRevenue += revenue;
        totalProductsSold += soldQty;
        theoreticalCash += dbProd.selling_price * soldQty;

        return {
          report_id: report.id,
          product_id: Number(p.product_id),
          initial_stock: Number(p.initial_stock),
          added_quantity: Number(p.added_quantity),
          returned_quantity: Number(p.returned_quantity),
          sold_quantity: soldQty,
          unit_price: dbProd.selling_price,
          total_revenue: revenue,
          variance: 0
        };
      }).filter(Boolean);

      if (reportLines.length > 0) {
        const { error: linesError } = await supabaseAdmin.from('report_lines').insert(reportLines);
        if (linesError) throw new Error(`Erreur insertion lignes: ${linesError.message}`);
      }
    }

    // 3. Mobile Money
    if (mobile_money && mobile_money.length > 0) {
      const { data: scales } = await supabaseAdmin.from('bonus_scales').select('*');
      const mmOps = mobile_money.map((op: any) => {
        let bonus = 0;
        if (op.operation_type === 'cash') {
          bonus = op.amount * (op.operator === 'OM' ? 0.0425 : 0.05);
        } else {
          const scale = scales?.find((s: any) =>
            s.operator === op.operator && s.operation_type === op.operation_type &&
            op.amount >= s.min_amount && op.amount <= s.max_amount
          );
          if (scale) bonus = scale.bonus_amount;
        }
        totalMobileMoneyBonus += bonus;
        return {
          report_id: report.id, operator: op.operator, operation_type: op.operation_type,
          amount: op.amount, calculated_bonus: bonus, calculated_balance: 0, fees: 0
        };
      });
      await supabaseAdmin.from('mobile_money_ops').insert(mmOps);
    }

    // 4. Mise à jour
    const cashVariance = theoreticalCash - counted_cash;

    await supabaseAdmin
      .from('reports')
      .update({
        theoretical_cash: theoreticalCash,
        cash_variance: cashVariance,
        total_products_revenue: totalProductsRevenue,
        total_products_sold: totalProductsSold,
        total_mobile_money_bonus: totalMobileMoneyBonus
      })
      .eq('id', report.id);

    return new Response(
      JSON.stringify({
        success: true, report_id: report.id, cash_variance: cashVariance,
        products_revenue: totalProductsRevenue, mm_bonus: totalMobileMoneyBonus
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
    )

  } catch (error) {
    console.log("ERREUR FATALE:", error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    })
  }
})