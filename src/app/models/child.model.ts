export interface Child {
  id: string;
  name: string;
  birthDate: string;
  sex: 'male' | 'female';
  country?: 'ro' | 'en' | 'it' | 'fr' | 'es' | 'de' | 'nl' | 'pl' | 'pt';
  createdAt: string;
  lastModified: string;
}
