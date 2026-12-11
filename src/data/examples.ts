export interface ExampleRequest {
  id: string;
  label: string;
  category: string;
  text: string;
}

export const EXAMPLE_REQUESTS: ExampleRequest[] = [
  {
    id: 'ecommerce',
    label: 'E-Commerce Storefront',
    category: 'Web & Retail',
    text: 'Build a modern e-commerce website for my clothing business. Customers should be able to browse products and purchase them. I need it ASAP. I will provide the product images.',
  },
  {
    id: 'photography',
    label: 'Photography Portfolio',
    category: 'Creative Services',
    text: 'Build a portfolio website for my photography business. Potential clients should be able to see my best shoots and reach out to book a session.',
  },
  {
    id: 'mobile-app',
    label: 'Mobile App Concept',
    category: 'Mobile Product',
    text: 'Build a simple, attractive and fast mobile application for local fitness trainers to share workout plans with their members.',
  },
];
