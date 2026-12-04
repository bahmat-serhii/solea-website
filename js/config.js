/* ==========================================================================
   Site configuration
   --------------------------------------------------------------------------
   !!! TEMPORARY PLACEHOLDERS !!!
   Contact details were not provided in the Figma design. Every value that
   starts with "TODO" is treated as "not configured":
     - "Contacts us" scrolls to the footer instead of dialing,
     - social links are shown but disabled ("Link coming soon").
   Replace the values below to make them live, e.g.
     phone:     '+380441234567'
     instagram: 'https://instagram.com/your-account'
     whatsapp:  'https://wa.me/380441234567'
     telegram:  'https://t.me/your-account'
   ========================================================================== */
window.SOLEA_CONFIG = {
  contacts: {
    phone: 'TODO_PHONE_NUMBER',
    instagram: 'TODO_INSTAGRAM_URL',
    whatsapp: 'TODO_WHATSAPP_URL',
    telegram: 'TODO_TELEGRAM_URL',
  },

  /* Booking form options. There is no booking backend yet: submitting the
     form only validates it and shows a "demo" confirmation. */
  booking: {
    // From the Figma "Service" dropdown (Nails / Hair / Skincare)
    services: [
      { id: 'nails', label: 'Nails' },
      { id: 'hair', label: 'Hair' },
      { id: 'skincare', label: 'Skincare' },
    ],
    // From the "Our Experts" section. "any" matches every service.
    masters: [
      { id: 'any', label: 'Any specialist', services: ['nails', 'hair', 'skincare'] },
      { id: 'emma', label: 'Emma — Cosmetologist', services: ['skincare'] },
      { id: 'mia', label: 'Mia — Nail artist', services: ['nails'] },
      { id: 'olivia', label: 'Olivia — Hair stylist', services: ['hair'] },
      { id: 'sophia', label: 'Sophia — Hair stylist', services: ['hair'] },
      { id: 'chloe', label: 'Chloe — Nail artist', services: ['nails'] },
    ],
    // TODO: confirm real opening hours. Slots follow the Figma note
    // ("10:00, 11:00, 12:00…").
    times: ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'],
    daysAhead: 14,
  },
};
