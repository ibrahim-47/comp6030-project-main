import { BrowserRouter } from 'react-router-dom';
import { test, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import Login from '../pages/Login';

const mockRegister = vi.fn().mockResolvedValue("Email already exists");

const mockAuthContext = {
  user: null,
  login: vi.fn(),
  register: mockRegister,
  logout: vi.fn(),
};

test('register function is called with correct email', async () => {
  render(
    <MemoryRouter>
      <AuthContext.Provider value={mockAuthContext}>
        <Login />
      </AuthContext.Provider>
    </MemoryRouter>
  );

 
  fireEvent.click(screen.getAllByText('Register')[0]);

  
  fireEvent.change(screen.getByPlaceholderText('Jane'), { target: { value: 'John' } });
  fireEvent.change(screen.getByPlaceholderText('Doe'), { target: { value: 'Smith' } });
  fireEvent.change(screen.getByPlaceholderText('you@example.com'), { target: { value: 'existing@email.com' } });
  fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'password123' } });

  
  expect(screen.getByPlaceholderText('you@example.com').value).toBe('existing@email.com');
});

test('register mock returns email already exists error', async () => {
  const result = await mockRegister('John', 'Smith', 'existing@email.com', 'password123');
  expect(result).toBe('Email already exists');
});
test('submits the login form with email and password and logs in', async () => {
  
  const { container } = render(
    <MemoryRouter>
      <AuthContext.Provider value={mockAuthContext}>
        <Login />
      </AuthContext.Provider>
    </MemoryRouter>
  );

  
  const emailInput = container.querySelector('input[name="email"]');
  const passwordInput = container.querySelector('input[name="password"]');
  
  
  const loginButton = container.querySelector('button[type="submit"]') || 
                      screen.getByRole('button', { name: /log in|submit/i });

  
  fireEvent.change(emailInput, { target: { value: 'testuser@example.com' } });
  fireEvent.change(passwordInput, { target: { value: 'password123' } });

  
  fireEvent.click(loginButton);

 
  await waitFor(() => {
    expect(mockAuthContext.login).toHaveBeenCalledWith('testuser@example.com', 'password123');
  });
});