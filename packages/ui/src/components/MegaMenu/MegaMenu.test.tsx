import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MegaMenu } from './MegaMenu';

const sections = [
  {
    label: 'Equipos',
    href: '/equipos',
    links: [
      { label: 'Primer equipo', href: '/equipos/primer-equipo' },
      { label: 'Femenino', href: '/equipos/femenino' },
    ],
  },
  { label: 'Partidos', href: '/partidos', links: [{ label: 'Calendario', href: '/partidos/calendario' }] },
];

const setup = () => render(<MegaMenu sections={sections} label="Navegación principal" />);

describe('MegaMenu', () => {
  it('opens a section panel on click', async () => {
    setup();
    const button = screen.getByRole('button', { name: 'Equipos' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: 'Primer equipo' })).not.toBeInTheDocument();
    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Primer equipo' })).toBeVisible();
  });

  it('closes the open section when another one opens', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Equipos' }));
    await userEvent.click(screen.getByRole('button', { name: 'Partidos' }));
    expect(screen.getByRole('button', { name: 'Equipos' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('button', { name: 'Partidos' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('closes on Escape and returns focus to the section button', async () => {
    setup();
    const button = screen.getByRole('button', { name: 'Equipos' });
    await userEvent.click(button);
    await userEvent.tab();
    expect(screen.getByRole('link', { name: 'Primer equipo' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveFocus();
  });

  it('closes on mousedown outside the navigation', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Equipos' }));
    fireEvent.mouseDown(document.body);
    expect(screen.getByRole('button', { name: 'Equipos' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes when focus leaves the navigation', async () => {
    render(
      <>
        <MegaMenu sections={sections} label="Navegación principal" />
        <button type="button">Fuera</button>
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Equipos' }));
    act(() => screen.getByRole('button', { name: 'Fuera' }).focus());
    expect(screen.getByRole('button', { name: 'Equipos' })).toHaveAttribute('aria-expanded', 'false');
  });
});
