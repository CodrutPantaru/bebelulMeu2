describe('Bebelul Meu - E2E Tests', () => {
  const TEST_EMAIL = 'kidboycodrut@gmail.com';
  const TEST_PASSWORD = '123456';

  before(() => {
    cy.clearAllLocalStorage();
  });

  describe('Authentication & Navigation', () => {
    it('should login with valid credentials', () => {
      cy.visit('/', { timeout: 10000 });
      cy.url({ timeout: 5000 }).should('include', '/');
      
      // Wait for login button to appear
      cy.contains('Autentificare', { timeout: 8000 }).should('be.visible').click();
      
      cy.get('input[type="email"]', { timeout: 5000 }).type(TEST_EMAIL);
      cy.get('input[type="password"]', { timeout: 5000 }).type(TEST_PASSWORD);
      
      cy.contains('button', 'Autentificare').click();

      // Should be logged in (check for app header)
      cy.contains('Măsurători', { timeout: 8000 }).should('be.visible');
    });
  });

  describe('Measurements Component', () => {
    beforeEach(() => {
      cy.visit('/', { timeout: 10000 });
      cy.contains('Măsurători', { timeout: 8000 }).should('be.visible');
    });

    it('should open measurements modal when button is clicked', () => {
      cy.contains('button', 'Adaugă Măsurare', { timeout: 5000 }).click();
      
      cy.contains('Adaugă măsurare', { timeout: 5000 }).should('be.visible');
      cy.contains('Tip Măsurare', { timeout: 5000 }).should('be.visible');
    });

    it('should show modal with correct button styles', () => {
      cy.contains('button', 'Adaugă Măsurare').click();
      
      // Verify modal appears with buttons
      cy.get('.modal', { timeout: 5000 }).should('be.visible');
      cy.get('.modal .btn-primary', { timeout: 5000 }).should('exist');
      cy.get('.modal .btn-secondary', { timeout: 5000 }).should('exist');
      
      // Close modal
      cy.get('.modal button').contains('✕').click();
      cy.get('.modal').should('not.exist');
    });
  });

  describe('Responsive Design', () => {
    it('should render modal footer correctly on mobile', () => {
      cy.viewport('iphone-x');
      cy.visit('/', { timeout: 10000 });
      cy.contains('button', 'Adaugă Măsurare', { timeout: 8000 }).click();
      
      // Modal footer should exist
      cy.get('.modal .modal-footer', { timeout: 5000 }).should('be.visible');
      cy.get('.modal .btn-primary', { timeout: 5000 }).should('exist');
    });

    it('should render modal footer correctly on desktop', () => {
      cy.viewport(1920, 1080);
      cy.visit('/', { timeout: 10000 });
      cy.contains('button', 'Adaugă Măsurare', { timeout: 8000 }).click();
      
      // Footer should exist and be visible
      cy.get('.modal .modal-footer', { timeout: 5000 }).should('be.visible');
      cy.get('.modal .btn-primary', { timeout: 5000 }).should('exist');
      cy.get('.modal .btn-secondary', { timeout: 5000 }).should('exist');
    });
  });
});
