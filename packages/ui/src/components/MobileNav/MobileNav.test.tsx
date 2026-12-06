import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MobileNav } from './MobileNav';

const sections = [
  { label: 'Partidos', href: '/partidos', links: [{ label: 'Calendario', href: '/partidos/calendario' }] },
];

describe('MobileNav', () => {
  it('toggles the navigation panel from the menu button', async () => {
    render(<MobileNav sections={sections} openLabel="Abrir menú" closeLabel="Cerrar menú" label="Menú" />);
    const button = screen.getByRole('button', { name: 'Abrir menú' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button).toHaveAccessibleName('Cerrar menú');
    expect(screen.getByRole('link', { name: 'Calendario' })).toBeVisible();
  });

  it('closes on Escape and returns focus to the menu button', async () => {
    render(<MobileNav sections={sections} openLabel="Abrir menú" closeLabel="Cerrar menú" label="Menú" />);
    await userEvent.click(screen.getByRole('button', { name: 'Abrir menú' }));
    await userEvent.keyboard('{Escape}');
    const button = screen.getByRole('button', { name: 'Abrir menú' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveFocus();
  });

  it('closes when focus leaves the navigation', async () => {
    render(
      <>
        <MobileNav sections={sections} openLabel="Abrir menú" closeLabel="Cerrar menú" label="Menú" />
        <button type="button">Fuera</button>
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Abrir menú' }));
    act(() => screen.getByRole('button', { name: 'Fuera' }).focus());
    expect(screen.getByRole('button', { name: 'Abrir menú' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes on mousedown outside the navigation', async () => {
    render(<MobileNav sections={sections} openLabel="Abrir menú" closeLabel="Cerrar menú" label="Menú" />);
    await userEvent.click(screen.getByRole('button', { name: 'Abrir menú' }));
    fireEvent.mouseDown(document.body);
    expect(screen.getByRole('button', { name: 'Abrir menú' })).toHaveAttribute('aria-expanded', 'false');
  });
});
