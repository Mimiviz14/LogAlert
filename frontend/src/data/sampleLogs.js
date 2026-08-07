export const sampleLogs = [
  {
    label: 'Błąd serwera 500',
    description: 'Internal Server Error',
    content: 'ERROR service=api HTTP 500: Internal Server Error while processing request',
  },
  {
    label: 'Baza danych 503',
    description: 'Brak dostępnych połączeń',
    content: 'ERROR service=orders HTTP 503: database connection pool exhausted after 30 seconds',
  },
  {
    label: 'Wygasły JWT 401',
    description: 'Brak autoryzacji',
    content: 'ERROR service=auth HTTP 401 Unauthorized: JWT token has expired',
  },
  {
    label: 'Nieprawidłowy JSON 400',
    description: 'Błędne dane w żądaniu',
    content: 'WARN POST /api/orders returned 400: JSON parse error, required field question is missing',
  },
];
