import React from 'react';
import { useCart, CartItem } from '../context/CartContext';
import { calculateCartTotal, formatCartTotal, getCartSelectionCount } from '../utils/cartPricing';
import '../styles/CartSidebar.css';

interface CartSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const CartSidebar: React.FC<CartSidebarProps> = ({ isOpen, onClose }) => {
  const { items, removeFromCart, removeVehicleCart, updateCartItem } = useCart();
  const totalItems = getCartSelectionCount(items);
  const totalPrice = formatCartTotal(calculateCartTotal(items));

  const handleRemoveService = (item: CartItem, serviceIndex: number) => {
    const services = item.services.filter((_, index) => index !== serviceIndex);
    if (services.length === 0 && !item.packageName) {
      removeFromCart(item.id);
      return;
    }

    updateCartItem(item.id, { ...item, services });
  };

  const handleRemoveVehicle = (vehicleVin: string) => {
    removeVehicleCart(vehicleVin);
  };

  // Group items by vehicle VIN
  const groupedByVehicle = items.reduce((acc, item) => {
    const key = item.vehicle.vin || `${item.vehicle.make}-${item.vehicle.model}-${item.vehicle.year}`;
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(item);
    return acc;
  }, {} as Record<string, CartItem[]>);

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div className="cart-overlay" onClick={onClose} />
      )}

      {/* Sidebar */}
      <div className={`cart-sidebar ${isOpen ? 'open' : ''}`}>
        <div className="cart-header">
          <h2>Your Cart</h2>
          <button className="cart-close" onClick={onClose}>×</button>
        </div>

        <div className="cart-content">
          {items.length === 0 ? (
            <div className="cart-empty">
              <p>Your cart is empty</p>
            </div>
          ) : (
            <div className="cart-items">
              {Object.entries(groupedByVehicle).map(([vehicleKey, vehicleItems]) => {
                const vehicle = vehicleItems[0].vehicle;
                return (
                  <div key={vehicleKey} className="cart-vehicle-group">
                    <div className="vehicle-header">
                      <div className="vehicle-info">
                        <h4>
                          {vehicle.year} {vehicle.make} {vehicle.model}
                        </h4>
                        {vehicle.trim && <p className="vehicle-trim">{vehicle.trim}</p>}
                      </div>
                      {vehicleItems[0].imageBase64 && (
                        <img
                          src={vehicleItems[0].imageBase64}
                          alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
                          className="vehicle-thumbnail"
                        />
                      )}
                    </div>

                    <div className="vehicle-items">
                      {vehicleItems.map((item) => (
                        <div key={item.id} className="cart-item">
                          <div className="item-content">
                            <div className="item-package">
                              {item.packageName && (
                                <span className="package-badge">{item.packageName}</span>
                              )}
                            </div>
                            {item.services.length > 0 && (
                              <div className="item-services">
                                {item.services.map((service, idx) => (
                                  <div key={idx} className="service-detail">
                                    <span className="service-name">{service.title}</span>
                                    <span className="service-price">{service.price}</span>
                                    <button
                                      type="button"
                                      className="remove-item-btn"
                                      onClick={() => handleRemoveService(item, idx)}
                                      title={`Remove ${service.title}`}
                                      aria-label={`Remove ${service.title}`}
                                    >
                                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="M4 7h16M10 11v6m4-6v6M5 7l1 13h12l1-13M9 7V4h6v3" />
                                      </svg>
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                            <div className="item-total">
                              Total: <strong>{formatCartTotal(calculateCartTotal([item]))}</strong>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      className="remove-vehicle-btn"
                      onClick={() => handleRemoveVehicle(vehicleKey)}
                    >
                      Remove All for this Vehicle
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="cart-footer">
          <div className="cart-summary">
            <div className="summary-line">
              <span>Total Items:</span>
              <strong>{totalItems}</strong>
            </div>
            <div className="summary-line total-line">
              <span>Total Price:</span>
              <strong>{totalPrice}</strong>
            </div>
          </div>
          <button className="checkout-btn">
            Proceed to Checkout
          </button>
        </div>
      </div>
    </>
  );
};

export default CartSidebar;
