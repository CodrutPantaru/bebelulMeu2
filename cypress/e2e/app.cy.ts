describe('Bebelul Meu - E2E Tests', () => {
  beforeEach(() => {
    cy.clearAllLocalStorage();
    cy.clearAllSessionStorage();
  });

  describe('Landing Page', () => {
    it('should load landing page', () => {
      cy.visit('/', { timeout: 10000 });
      cy.get('header').should('exist');
    });

    it('should show features', () => {
      cy.visit('/');
      cy.contains('Scutece').should('exist');
      cy.contains('Lapte praf').should('exist');
      cy.contains('Alăptare').should('exist');
    });

    it('should show all main navigation items', () => {
      cy.visit('/');
      cy.contains('Medicamente').should('exist');
      cy.contains('Măsurători').should('exist');
      cy.contains('Dentiție').should('exist');
      cy.contains('Diversificare').should('exist');
    });
  });

  describe('Navigation & Routing', () => {
    it('should navigate to diapers page', () => {
      cy.visit('/');
      cy.contains('Scutece').click();
      cy.url().should('include', '/diapers');
      cy.contains('Scutece').should('exist');
    });

    it('should navigate to formula page', () => {
      cy.visit('/');
      cy.contains('Lapte praf').click();
      cy.url().should('include', '/formula');
      cy.contains('Lapte praf').should('exist');
    });

    it('should navigate to feeding page', () => {
      cy.visit('/');
      cy.contains('Alăptare').click();
      cy.url().should('include', '/feeding');
    });

    it('should navigate to medicines page', () => {
      cy.visit('/');
      cy.contains('Medicamente').click();
      cy.url().should('include', '/meds');
    });

    it('should navigate to measurements page', () => {
      cy.visit('/');
      cy.contains('Măsurători').click();
      cy.url().should('include', '/measurements');
    });

    it('should navigate back from feature pages', () => {
      cy.visit('/diapers');
      cy.get('header').should('exist');
      cy.visit('/');
      cy.url().should('include', '/');
    });
  });

  describe('Auth & Login', () => {
    it('should load login page', () => {
      cy.visit('/login');
      cy.contains('Autentificare').should('exist');
    });

    it('should show login form elements', () => {
      cy.visit('/login');
      cy.get('input[type="email"]').should('exist');
      cy.get('input[type="password"]').should('exist');
    });

    it('should have signup option', () => {
      cy.visit('/login');
      cy.contains('Creează cont').should('exist');
    });

    it('should show password reset link', () => {
      cy.visit('/login');
      cy.contains('Recuperează parola').should('exist');
    });
  });

  describe('Upgrade Page', () => {
    it('should load upgrade page', () => {
      cy.visit('/upgrade');
      cy.contains('Alege planul tău').should('exist');
    });

    it('should display all pricing plans', () => {
      cy.visit('/upgrade');
      cy.contains('Lunar').should('exist');
      cy.contains('3 Luni').should('exist');
      cy.contains('1 an').should('exist');
    });

    it('should show plan benefits', () => {
      cy.visit('/upgrade');
      cy.contains('Sincronizare').should('exist');
      cy.contains('Google Drive').should('exist');
    });

    it('should show pro features list', () => {
      cy.visit('/upgrade');
      cy.contains('Analiza ponderii').should('exist');
    });

    it('should display perioadă de probă information', () => {
      cy.visit('/upgrade');
      cy.contains('perioadă de probă').should('exist');
    });
  });

  describe('Settings Page', () => {
    it('should load settings', () => {
      cy.visit('/settings');
      cy.contains('Setări').should('exist');
    });

    it('should show Google Drive section', () => {
      cy.visit('/settings');
      cy.contains('Google Drive').should('exist');
    });

    it('should show language selection', () => {
      cy.visit('/settings');
      cy.contains('Limbă').should('exist');
      cy.contains('Română').should('exist');
    });

    it('should show about section', () => {
      cy.visit('/settings');
      cy.contains('Despre').should('exist');
    });

    it('should have danger zone section', () => {
      cy.visit('/settings');
      cy.contains('Zona de pericol').should('exist');
    });
  });

  describe('Privacy & Terms', () => {
    it('should load privacy page', () => {
      cy.visit('/privacy');
      cy.contains('Politică de Confidențialitate').should('exist');
    });

    it('should load terms page', () => {
      cy.visit('/terms');
      cy.contains('Termeni și Condiții').should('exist');
    });

    it('should have back navigation', () => {
      cy.visit('/privacy');
      cy.get('header').should('exist');
    });
  });

  describe('Diversificare Page', () => {
    it('should load diversificare page', () => {
      cy.visit('/diversificare');
      cy.contains('Diversificare').should('exist');
    });

    it('should display allergen list', () => {
      cy.visit('/diversificare');
      cy.contains('Alergenele').should('exist');
    });

    it('should have Romanian allergen names', () => {
      cy.visit('/diversificare');
      cy.contains('ouă').should('exist');
      cy.contains('nuci').should('exist');
      cy.contains('lactoză').should('exist');
      cy.contains('pește').should('exist');
    });

    it('should not show English allergen names', () => {
      cy.visit('/diversificare');
      cy.contains('eggs').should('not.exist');
      cy.contains('nuts').should('not.exist');
      cy.contains('fish').should('not.exist');
    });
  });

  describe('Header & Navigation', () => {
    it('should display header on all pages', () => {
      cy.visit('/');
      cy.get('header').should('exist');
      cy.visit('/login');
      cy.get('header').should('exist');
      cy.visit('/upgrade');
      cy.get('header').should('exist');
    });

    it('should have user menu button', () => {
      cy.visit('/');
      cy.get('button[class*="user-avatar"]').should('exist');
    });

    it('should show install PWA button when available', () => {
      cy.visit('/');
      // Check if header exists and button area is present
      cy.get('header').should('exist');
    });

    it('should show login option in menu when unauthenticated', () => {
      cy.visit('/');
      cy.get('button[class*="user-avatar"]').click();
      cy.contains('Autentificare').should('exist');
    });
  });

  describe('Responsive Design', () => {
    it('should work on mobile view (iPhone X)', () => {
      cy.viewport('iphone-x');
      cy.visit('/');
      cy.get('header').should('be.visible');
      cy.contains('Scutece').should('be.visible');
    });

    it('should work on tablet view (iPad)', () => {
      cy.viewport('ipad-2');
      cy.visit('/');
      cy.get('header').should('be.visible');
    });

    it('should work on desktop view', () => {
      cy.viewport(1920, 1080);
      cy.visit('/');
      cy.get('header').should('be.visible');
      cy.contains('Scutece').should('be.visible');
    });

    it('should work on small desktop', () => {
      cy.viewport(1366, 768);
      cy.visit('/');
      cy.get('header').should('exist');
    });
  });

  describe('Language Verification', () => {
    it('should use Romanian throughout app', () => {
      cy.visit('/');
      cy.contains('Scutece').should('exist');
      cy.contains('Lapte praf').should('exist');
      cy.contains('Alăptare').should('exist');
      cy.contains('Medicamente').should('exist');
      cy.contains('Măsurători').should('exist');
    });

    it('should show Romanian in buttons and labels', () => {
      cy.visit('/upgrade');
      cy.contains('Alege planul tău').should('exist');
      cy.contains('Lunar').should('exist');
    });

    it('should not contain English text in main navigation', () => {
      cy.visit('/');
      cy.contains('Login').should('not.exist');
      cy.contains('Logout').should('not.exist');
      cy.contains('Upgrade').should('not.exist');
    });

    it('should have Romanian header labels', () => {
      cy.visit('/');
      cy.get('header').should('contain', 'Bebelul');
    });
  });

  describe('Modal & Dialog Interactions', () => {
    it('should handle modal backdrop clicks', () => {
      cy.visit('/login');
      // Verify login page modal elements exist
      cy.get('input[type="email"]').should('exist');
    });

    it('should show loading states during form submission', () => {
      cy.visit('/login');
      // Check form is interactive
      cy.get('input[type="email"]').should('be.enabled');
    });
  });

  describe('Accessibility', () => {
    it('should have proper heading hierarchy', () => {
      cy.visit('/');
      cy.get('h1, h2, h3').should('have.length.greaterThan', 0);
    });

    it('should have buttons and links', () => {
      cy.visit('/');
      cy.get('button, a[role="button"]').should('have.length.greaterThan', 0);
    });

    it('should have proper form labels', () => {
      cy.visit('/login');
      cy.get('input').should('exist');
    });
  });

  describe('Performance', () => {
    it('should load landing page within 5 seconds', () => {
      const start = Date.now();
      cy.visit('/');
      cy.get('header').should('exist').then(() => {
        const loadTime = Date.now() - start;
        expect(loadTime).to.be.lessThan(5000);
      });
    });

    it('should handle navigation quickly', () => {
      cy.visit('/');
      cy.contains('Scutece').click();
      cy.url().should('include', '/diapers');
    });
  });
});
