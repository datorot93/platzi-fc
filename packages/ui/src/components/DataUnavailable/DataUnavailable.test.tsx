import { render, screen } from '@testing-library/react';
import { DataUnavailable } from './DataUnavailable';

describe('DataUnavailable', () => {
  it('anuncia el estado como status', () => {
    render(<DataUnavailable title="Datos no disponibles" description="Vuelve a intentarlo en unos minutos." />);
    expect(screen.getByRole('status')).toHaveTextContent('Datos no disponibles');
  });
});
