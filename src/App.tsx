import { BrowserRouter } from 'react-router-dom';
import { ParkingProvider } from '@/context/ParkingContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { AppRoutes } from '@/routes/AppRoutes';

export function App() {
  return (
    <ThemeProvider>
      <ParkingProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ParkingProvider>
    </ThemeProvider>
  );
}

export default App;
