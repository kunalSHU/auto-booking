import React, { useState } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import BookingAppointment from './pages/BookingAppointment';
import VehiclePage from './pages/VehiclePage';
import ServiceSelection from './pages/ServiceSelectionPage';
import LandingPage from './pages/LandingPage';
import { CartProvider } from './context/CartContext';
import CartSidebar from './Components/CartSidebar';
import { Navigate } from 'react-router-dom';

const AppContent: React.FC = () => {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      <CartSidebar
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        onCheckout={() => navigate('/booking-appointment')}
      />
      <Routes>
        <Route path="/" element={<LandingPage onCartClick={() => setIsCartOpen(true)} />} />
        <Route path="/select-vehicle" element={<VehiclePage onCartClick={() => setIsCartOpen(true)} />} />
        <Route path="/vehicle" element={<Navigate to="/select-vehicle" replace />} />
        <Route path="/select-services" element={<ServiceSelection />} />
        <Route path="/booking-appointment" element={<BookingAppointment />} />
        <Route path="/schedule" element={<BookingAppointment />} />
        {/* <Route path="/manage-appointment" element={<AppointmentSummary />} /> */}
      </Routes>
    </>
  )
}

const App: React.FC = () => {
  return (
    <CartProvider>
      <div className='App'>
        <AppContent />
      </div>
    </CartProvider>
  )
}

export default App;
