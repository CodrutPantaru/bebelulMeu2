export interface Child {
  id: string;
  name: string;
  birthDate: string;
  sex: 'male' | 'female';
  country?: 'ro' | 'en' | 'it';
  createdAt: string;
  lastModified: string;
}
