// Simple Supabase connection test
// Add this temporarily to your App.tsx to debug

const testSupabaseConnection = async () => {
  console.log('Testing Supabase connection...')
  console.log('URL:', import.meta.env.VITE_SUPABASE_URL)
  console.log('Key:', import.meta.env.VITE_SUPABASE_ANON_KEY?.substring(0, 20) + '...')
  
  try {
    const { data, error } = await supabase
      .from('donors')
      .select('count(*)')
      .limit(1)
    
    console.log('Connection test result:', { data, error })
  } catch (err) {
    console.error('Connection error:', err)
  }
}

// Call this in useEffect
testSupabaseConnection()