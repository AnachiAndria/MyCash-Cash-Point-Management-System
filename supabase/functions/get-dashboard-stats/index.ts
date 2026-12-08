// supabase/functions/get-dashboard-stats/index.ts
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from 'https://esm.sh/@supabase/supabase-js@2/cors'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { month, year } = await req.json();
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDate = `${year}-${String(month).padStart(2, '0')}-31`;

    // 1. Récupérer tous les rapports du mois
    const { data: reports } = await supabaseAdmin
      .from('reports')
      .select('*')
      .gte('date', startDate)
      .lte('date', endDate);

    // 2. Calculer les totaux généraux
    const totalRevenue = reports?.reduce((sum, r) => sum + (r.total_products_revenue || 0), 0) || 0;
    const totalVariance = reports?.reduce((sum, r) => sum + (r.cash_variance || 0), 0) || 0;
    const totalTransfers = reports?.reduce((sum, r) => sum + (r.transfer_cash_1 || 0) + (r.transfer_cash_2 || 0), 0) || 0;

    // 3. Compter les cash points et les rapports
    const reportIds = reports?.map(r => r.id) || [];
    const uniqueAgents = new Set(reports?.map(r => r.agent_id)).size;

    // 4. Récupérer les détails par produit (via report_lines)
    let productStats: any[] = [];
    if (reportIds.length > 0) {
      const { data: lines } = await supabaseAdmin
        .from('report_lines')
        .select('product_id, initial_stock, added_quantity, sold_quantity, products(name)')
        .in('report_id', reportIds);

      // Agréger par produit
      const productMap: Record<number, { name: string, appro: number, vente: number, stock: number }> = {};
      lines?.forEach((line: any) => {
        const prodName = line.products?.name || 'Inconnu';
        if (!productMap[line.product_id]) {
          productMap[line.product_id] = { name: prodName, appro: 0, vente: 0, stock: 0 };
        }
        productMap[line.product_id].appro += line.added_quantity || 0;
        productMap[line.product_id].vente += line.sold_quantity || 0;
        productMap[line.product_id].stock += (line.initial_stock + line.added_quantity - line.sold_quantity) || 0;
      });
      productStats = Object.values(productMap).slice(0, 5); // On garde les 5 premiers
    }

    // 5. Calculer le revenu par mois (pour le graphique)
    const { data: allReports } = await supabaseAdmin
      .from('reports')
      .select('date, total_products_revenue');

    const monthlyRevenue: Record<string, number> = {};
    allReports?.forEach((r: any) => {
      const m = new Date(r.date).toLocaleDateString('fr-FR', { month: 'short' });
      monthlyRevenue[m] = (monthlyRevenue[m] || 0) + (r.total_products_revenue || 0);
    });

    const revenueChart = Object.entries(monthlyRevenue).map(([mois, revenu]) => ({ mois, revenu }));

    return new Response(
      JSON.stringify({
        success: true,
        total_revenue: totalRevenue,
        total_variance: totalVariance,
        total_transfers: totalTransfers,
        reports_count: reports?.length || 0,
        agents_count: uniqueAgents,
        product_stats: productStats,
        revenue_chart: revenueChart
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
    );

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    })
  }
})