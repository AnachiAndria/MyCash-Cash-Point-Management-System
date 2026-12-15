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

    // 1. Récupérer TOUS les rapports
    const { data: allReports, error } = await supabaseAdmin
      .from('reports')
      .select(`*, profiles (full_name, cash_point)`)
      .order('date', { ascending: false });

    if (error) throw error;

    // 2. Filtrer les rapports du mois sélectionné (pour les totaux, top agents, produits...)
    const reports = allReports?.filter((r: any) => {
      const d = new Date(r.date);
      return d.getMonth() + 1 === month && d.getFullYear() === year;
    }) || [];

    // 3. Totaux généraux
    const totalRevenue = reports.reduce((sum, r) => sum + (r.total_products_revenue || 0), 0);
    const totalVariance = reports.reduce((sum, r) => sum + (r.cash_variance || 0), 0);
    const totalTransfers = reports.reduce((sum, r) => sum + (r.transfer_cash_1 || 0) + (r.transfer_cash_2 || 0), 0);

    // 4. Compter les agents uniques
    const uniqueAgents = new Set(reports.map(r => r.agent_id)).size;

    // 5. Versements par cash point
    const transfersByCashPoint: Record<string, { cash_point: string, agent_name: string, total: number }> = {};
    reports.forEach((r: any) => {
      const cp = r.profiles?.cash_point || 'Inconnu';
      const agent = r.profiles?.full_name || 'Agent inconnu';
      if (!transfersByCashPoint[cp]) {
        transfersByCashPoint[cp] = { cash_point: cp, agent_name: agent, total: 0 };
      }
      transfersByCashPoint[cp].total += (r.transfer_cash_1 || 0) + (r.transfer_cash_2 || 0);
    });
    const transfersList = Object.values(transfersByCashPoint);

    // 6. CLASSEMENT DES AGENTS PAR REVENU (Top Agents)
    const agentsRevenue: Record<string, { name: string, cash_point: string, revenue: number, reports: number }> = {};
    reports.forEach((r: any) => {
      const agentId = r.agent_id;
      const name = r.profiles?.full_name || 'Agent inconnu';
      const cp = r.profiles?.cash_point || 'Inconnu';
      if (!agentsRevenue[agentId]) {
        agentsRevenue[agentId] = { name, cash_point: cp, revenue: 0, reports: 0 };
      }
      agentsRevenue[agentId].revenue += (r.total_products_revenue || 0);
      agentsRevenue[agentId].reports += 1;
    });
    const topAgents = Object.values(agentsRevenue).sort((a, b) => b.revenue - a.revenue).slice(0, 3);

    // 7. Détails par produit
    const reportIds = reports.map(r => r.id);
    let productStats: any[] = [];
    if (reportIds.length > 0) {
      const { data: lines } = await supabaseAdmin
        .from('report_lines')
        .select('product_id, initial_stock, added_quantity, sold_quantity, products(name)')
        .in('report_id', reportIds);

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
      productStats = Object.values(productMap).slice(0, 5);
    }

    // 8. Revenu par mois (graphique) — UNIQUEMENT pour l'année sélectionnée
    const monthlyRevenue: Record<string, number> = {};
    allReports
      ?.filter((r: any) => new Date(r.date).getFullYear() === year) // <-- FILTRE ANNÉE
      .forEach((r: any) => {
        const m = new Date(r.date).toLocaleDateString('fr-FR', { month: 'short' });
        monthlyRevenue[m] = (monthlyRevenue[m] || 0) + (r.total_products_revenue || 0);
      });

    const revenueChart = Object.entries(monthlyRevenue).map(([mois, revenu]) => ({
      mois,
      revenu,
      annee: year,
    }));

    return new Response(
      JSON.stringify({
        success: true,
        total_revenue: totalRevenue,
        total_variance: totalVariance,
        total_transfers: totalTransfers,
        reports_count: reports.length,
        agents_count: uniqueAgents,
        product_stats: productStats,
        revenue_chart: revenueChart,
        transfers_list: transfersList,
        top_agents: topAgents
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
    );

  } catch (error) {
    console.log("ERREUR:", error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    })
  }
})