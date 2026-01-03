export const environment = {
  production: true,
  supabase: {
    url: 'https://onpmkgcrxyfkwpkdqxep.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9ucG1rZ2NyeHlma3dwa2RxeGVwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyMjY3MDYsImV4cCI6MjA4MjgwMjcwNn0.J9ajU7qKb7TSp4WFp63tvHAsopbrizPJExyaOiJS6RQ',
  },
  stripe: {
    // Setează din env vars în CI/CD
    priceId: 'price_xxx', // Price ID pentru subscription
  },
  features: {
    enableAnalytics: true,
    enableErrorTracking: true,
  },
};
