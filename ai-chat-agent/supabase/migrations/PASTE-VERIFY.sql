select
  (select count(*) from information_schema.tables
     where table_schema = 'public' and table_name in ('clients','leads')
   ) as tables_expected_2,
  (select count(*) from information_schema.columns
     where table_schema = 'public' and table_name = 'clients'
       and column_name in ('id','name','tagline','greeting','phone','email',
                           'service_area','hours','services','faqs','policies',
                           'tone','active','created_at','portal_hash','portal_enabled')
   ) as client_columns_expected_16,
  (select count(*) from information_schema.columns
     where table_schema = 'public' and table_name = 'leads'
   ) as lead_columns_present,
  (select count(*) from public.clients) as clients_seeded,
  (select count(*) from public.leads) as leads_present;
