// supabase/functions/calculate-payroll/index.ts
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from 'https://esm.sh/@supabase/supabase-js@2/cors'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { agent_id, month, year } = await req.json();
    console.log("Calcul de paie pour:", agent_id, month, year);

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // 1. Récupérer les paramètres de paie
    const { data: settings } = await supabaseAdmin
      .from('payroll_settings')
      .select('*')
      .single();

    if (!settings) throw new Error('Paramètres de paie non configurés.');

    // 2. Récupérer les rapports de l'agent pour le mois — UNIQUEMENT VALIDÉS
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDate = `${year}-${String(month).padStart(2, '0')}-31`;

    const { data: reports, error: reportsError } = await supabaseAdmin
      .from('reports')
      .select('*')
      .eq('agent_id', agent_id)
      .eq('status', 'valide')   // <-- AJOUT : on ne compte que les rapports validés
      .gte('date', startDate)
      .lte('date', endDate);

    if (reportsError) throw reportsError;

    // 3. Calculer les jours travaillés et les écarts cumulés
    const daysWorked = reports?.length || 0;
    const totalVariance = reports?.reduce((sum, r) => sum + (r.cash_variance || 0), 0) || 0;
    
    // On ne garde que les écarts négatifs pour les retenues
    const negativeVariance = reports?.reduce((sum, r) => {
      return sum + (r.cash_variance < 0 ? r.cash_variance : 0);
    }, 0) || 0;

    // 4. Calculs
    const totalMeal = settings.daily_meal * daysWorked;
    const totalSalary = settings.daily_salary * daysWorked;
    const prime = settings.prime_per_unit * daysWorked;
    const totalGains = totalMeal + totalSalary + prime;
    const totalRetenue = Math.abs(negativeVariance);
    const netAPayer = totalGains - totalRetenue;

    // 5. Retourner le résultat
    return new Response(
      JSON.stringify({
        success: true,
        agent_id,
        month,
        year,
        days_worked: daysWorked,
        meal: totalMeal,
        salary: totalSalary,
        prime: prime,
        total_gains: totalGains,
        total_retenue: totalRetenue,
        net_a_payer: netAPayer,
        total_variance: totalVariance,
        details: {
          daily_salary: settings.daily_salary,
          daily_meal: settings.daily_meal,
          prime_per_unit: settings.prime_per_unit
        }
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