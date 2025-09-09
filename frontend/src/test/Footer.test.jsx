import React from 'react';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import Footer from '../components/Footer';

describe('Footer Component', () => {
  it('renders the footer text correctly', () => {
    render(
      <BrowserRouter>
        <Footer />
      </BrowserRouter>
    );
    
    // Check for the current year in the footer
    const currentYear = new Date().getFullYear().toString();
    expect(screen.getByText(new RegExp(currentYear))).toBeInTheDocument();
    
    // Check for the developer name
    expect(screen.getByText(/Praveen Nagula/i)).toBeInTheDocument();
    
    // Check for the "Built with" text
    expect(screen.getByText(/Built with Pinecone \+ OpenAI/i)).toBeInTheDocument();
  });
  
  it('has a link to the developer profile', () => {
    render(
      <BrowserRouter>
        <Footer />
      </BrowserRouter>
    );
    
    const devLink = screen.getByText(/Praveen Nagula/i);
    expect(devLink.tagName).toBe('A');
    expect(devLink).toHaveAttribute('href', 'https://github.com/praveen-nagula');
    expect(devLink).toHaveAttribute('target', '_blank');
  });
});
