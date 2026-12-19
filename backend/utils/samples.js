'use strict';

// Clearly labelled sample data. These are planning examples only and are NOT
// live availability, prices, reservations or booking confirmations.

const demoNotice = 'Sample listings for planning only — not live availability, confirmed prices, or a booking.';

const sampleFlights = [
    { airline: 'Air India', departure: '08:30 AM', arrival: '12:30 PM', duration: '4 Hours', price: '₹18,500' },
    { airline: 'IndiGo', departure: '11:00 AM', arrival: '03:15 PM', duration: '4 Hours 15 Minutes', price: '₹15,200' },
    { airline: 'Emirates', departure: '06:45 PM', arrival: '11:00 PM', duration: '4 Hours 15 Minutes', price: '₹22,000' }
];

const sampleStays = [
    {
        name: 'Luxury Hotel',
        description: 'Enjoy a comfortable stay with premium facilities.',
        image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=700',
        price: '₹4,500',
        rating: '4.8',
        type: 'hotel'
    },
    {
        name: 'Beautiful Resort',
        description: 'Relax and enjoy a peaceful holiday experience.',
        image: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=700',
        price: '₹6,000',
        rating: '4.9',
        type: 'resort'
    },
    {
        name: 'Private Villa',
        description: 'Enjoy privacy and a beautiful home-like atmosphere.',
        image: 'https://images.unsplash.com/photo-1613977257363-707ba9348227?w=700',
        price: '₹8,500',
        rating: '4.7',
        type: 'villa'
    },
    {
        name: 'Cozy Homestay',
        description: 'Experience local living and culture.',
        image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=700',
        price: '₹3,200',
        rating: '4.6',
        type: 'homestay'
    },
    {
        name: 'Mountain Cabin',
        description: 'Peaceful escapes close to nature.',
        image: 'https://images.unsplash.com/photo-1510798831971-661eb04b3739?w=700',
        price: '₹4,100',
        rating: '4.7',
        type: 'cabin'
    }
];

module.exports = { demoNotice, sampleFlights, sampleStays };
