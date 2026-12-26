import { getServicePhoto } from './servicePhotos';

describe('getServicePhoto', () => {
  it('uses the service-specific JPEG when a matching image is available', () => {
    const photo = getServicePhoto({ name: 'Brake Pads & Rotors Replacement', cat: 'Brakes' }, 0);

    expect(photo.serviceImage).toBe(
      '/autovivo/services/service_images/Brake%20Pads%20%26%20Rotors%20Replacement.jpeg'
    );
  });

  it('uses package-specific images for universal package services', () => {
    ['Bronze', 'Silver', 'Gold'].forEach(tier => {
      const photo = getServicePhoto({ name: `${tier} Package`, cat: 'Packages' }, 0);

      expect(photo.serviceImage).toBe(
        `/autovivo/services/service_images/${tier}%20Package.jpeg`
      );
    });
  });

  it('continues to use the existing category photo when there is no matching JPEG', () => {
    const photo = getServicePhoto({ name: 'Wheel Alignment', cat: 'Brakes' }, 0);

    expect(photo.serviceImage).toBeUndefined();
    expect(photo.fallback).toBe('/autovivo/services/jack-lift-800.jpg');
  });
});
