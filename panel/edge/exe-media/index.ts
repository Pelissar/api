import {createMediaHandler} from './wa-media.mjs';
Deno.serve(createMediaHandler({env:{SUPABASE_URL:Deno.env.get('SUPABASE_URL'),SUPABASE_ANON_KEY:Deno.env.get('SUPABASE_ANON_KEY'),COEXY_API_KEY:Deno.env.get('COEXY_API_KEY')}}));
