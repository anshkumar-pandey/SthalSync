import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { ParkingProvider } from '@/context/ParkingContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { AppRoutes } from '@/routes/AppRoutes';

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ParkingProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </ParkingProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
