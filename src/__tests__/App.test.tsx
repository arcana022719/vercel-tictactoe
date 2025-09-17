import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

test('renders TicTacToe Game title', () => {
  render(<App />);
  const titleElement = screen.getByText(/TicTacToe Game/i);
  expect(titleElement).toBeInTheDocument();
});

test('shows romantic overlay on win and hides on play again', async () => {
  render(<App />);
  const user = userEvent.setup();

  // Find all 9 board squares (buttons with empty accessible name initially)
  const squares = screen.getAllByRole('button', { name: '' });
  expect(squares).toHaveLength(9);

  // X: 0, O: 3, X: 1, O: 4, X: 2 -> X wins top row
  const moveOrder = [0, 3, 1, 4, 2];
  for (const idx of moveOrder) {
    await user.click(squares[idx]);
  }

  // Overlay should appear with message
  const overlay = await screen.findByRole('dialog', { name: /love message/i });
  expect(overlay).toBeInTheDocument();
  expect(within(overlay).getByText(/I love you Yumiiiiiiiii/i)).toBeInTheDocument();
  expect(within(overlay).getByText(/Winner:\s*X/i)).toBeInTheDocument();

  // Click Play again to reset
  await user.click(screen.getByRole('button', { name: /Play again/i }));

  // Overlay should disappear
  expect(screen.queryByText(/I Love You/i)).not.toBeInTheDocument();
});
