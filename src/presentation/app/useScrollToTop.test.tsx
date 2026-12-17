import { fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, useNavigate } from 'react-router-dom';
import { useScrollToTop } from './useScrollToTop';

function Page() {
  useScrollToTop();
  const navigate = useNavigate();
  return (
    <>
      <Link to="/b">next</Link>
      <Link to="/b?s=1">query</Link>
      <button onClick={() => navigate(-1)}>back</button>
    </>
  );
}

it('scrolls up for a followed link, not for a query change or going back', () => {
  const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
  render(<Page />, { wrapper: MemoryRouter });
  expect(scrollTo).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('next'));
  expect(scrollTo).toHaveBeenCalledExactlyOnceWith(0, 0);
  fireEvent.click(screen.getByText('query'));
  fireEvent.click(screen.getByText('back'));
  fireEvent.click(screen.getByText('back'));
  expect(scrollTo).toHaveBeenCalledTimes(1);
});
