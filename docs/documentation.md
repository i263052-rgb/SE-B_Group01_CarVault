# CAR VAULT — Code Explanation & Documentation (Hamza Taqvim, 26I-3054)

This guide explains how your 3 pages work in simple English so you can confidently present the project and answer viva questions.

## 1. File Organization
- **`index.html` (Home Page):** Shows the `CAR VAULT` header, *"Find Your Perfect Car"* heading, hero image, 4 stat boxes (`80+ Vehicles`, `06 Luxury Brands`, `100% Passion`, `24/7 Support`), **Explore Cars** button, **Featured Cars** (`BMW M5`, `Mercedes C400`), **Popular Brands** links, and footer.
- **`pages/explore-cars.html` (Explore Cars Page):** Shows the *"Explore Our Cars"* heading, search bar, sort dropdown, left **FILTERS** sidebar (Brand, Price, Type + **Apply** / **Reset** buttons), and responsive car grid.
- **`pages/car-details.html` (Car Details Page):** Shows breadcrumbs (`Home / Explore Cars / [Car Name]`), main photo + 3 clickable thumbnails, car specs (`Brand New · 2026`, Price, Engine, Fuel, Transmission, Type), **BOOK** button, **Wishlist** button, Description, and Monthly Installment Estimator.

## 2. How the CSS Works
- **`css/common.css`:** Defines CSS variables in `:root` for the theme (`--navy: #111827`, `--gold: #d9a441`, `--white: #ffffff`, `--light-grey: #f3f4f6`), shared buttons, navbar, car cards, footer, and modal dialogs.
- **`css/pages.css`:** Styles page-specific layouts (like the 2-column Featured grid, Explore sidebar + grid, Details split view) and uses `@media` queries for mobile responsiveness.

## 3. How the JavaScript Connects Everything
1. **`js/cars-data.js`:** Holds `CAR_VAULT_CARS`, an array of 10 brand-new 2026 car objects. Each object stores `id`, `brand`, `model`, `price` (numeric PKR), `priceLabel`, `type`, `engine`, `fuel`, `transmission`, `image`, `gallery`, and `description`.
2. **`js/common.js`:**
   - Injects the shared navbar and footer using `PATH_PREFIX` (`""` on root, `"../"` inside `pages/`).
   - Manages the **Wishlist** using `localStorage.getItem("carvault_wishlist")` and `localStorage.setItem(...)` so saved cars stay saved after refreshing or switching pages.
   - Runs the **4-State Test Drive Booking Flow** inside a modal:
     - **State 1 (Empty Form):** Opens with empty inputs and the chosen car selected.
     - **State 2 (Filled Form):** Saves user input on submit (`currentBookingDraft`).
     - **State 3 (Success):** If name, date, time, 10–13 digit phone, and valid email pass, saves a demo record to `localStorage` and shows `"Booking Confirmed! Your test drive booking request has been submitted."` with a **Back to Car** button.
     - **State 4 (Failed Validation):** If phone or email is invalid, shows `"Incorrect phone number or email. Please enter again."` with a **Try Again** button that restores State 2 with the user's input preserved.
3. **`js/home.js`:** Filters `CAR_VAULT_CARS` for `car.featured === true` and renders the 2 featured cards, plus links each Popular Brand to `pages/explore-cars.html?brand=...`.
4. **`js/explore.js`:** Reads `?brand=` or `?search=` from `window.location.search`, filters `CAR_VAULT_CARS` by search text, selected brand checkboxes, PKR price brackets (`10-50`, `50-100`, `100-plus`), and body type checkboxes, then sorts and updates the grid and result count.
5. **`js/car-details.js`:** Reads `?id=` from the URL, calls `getCarById(carId)`, populates the specs, switches the main image when gallery thumbnails are clicked, syncs the Wishlist button, and calculates estimated monthly installments (`financedAmount / months`).
# Documentation - CarVault (Roll No: 26i-3053)
- **Pages Developed:** bout.html, contact.html, aq.html
- **Styling:** Luxury black/gold theme (style.css) with responsive layout and images/ assets.
- **Navigation:** Standardized header navigation including the REVIEWS link across all pages.
# CarVault Module Documentation — 26i-3051
- **Author:** 26i-3051
- **Branch:** i263051
- **Pages Implemented:**
  1. pages/offers.html (css/offers-theme.css, js/offers.js) — Promotional deals, limited-time vehicle discounts, and PKR pricing.
  2. pages/reviews.html (css/reviews-theme.css, js/reviews.js) — Verified buyer ratings, star filters, and customer testimonials.
  3. pages/saved-cars.html (css/saved-cars-theme.css, js/saved-cars.js) — Wishlist management using localStorage (carvault_saved_cars), PKR pricing, vehicle details modal, and empty-state handling.

# CARVAULT --- Code Explanation & Documentation (26I-3052)

This guide explains my three pages in simple English so I can
confidently present the project and answer viva questions.

## 1. File Organization

-   **`pages/brands.html` (Explore Our Brands Page):** Displays
    different car brands in a card layout. Visitors can explore
    available brands and use the brand search feature to find a
    particular brand. Each brand card provides a way to open its
    collection.

-   **`pages/porsche.html` (Porsche Brand Collection Page):** Presents
    Porsche as a selected car brand. It introduces the brand and
    displays its available car models so visitors can explore its
    collection.

-   **`pages/new-arrivals.html` (What's Next -- New Arrivals Page):**
    Showcases the latest and upcoming car models in an editorial-style
    layout. It uses new-arrival labels to highlight models and includes
    a recommendation quiz to help visitors explore suitable options.

## 2. How the CSS Works

The shared CarVault stylesheet maintains the same design across the
website.

-   **CSS Variables (`:root`):** Store the main colours, text colours,
    background colours, font family, border styles and transition
    settings. This makes it easier to maintain a consistent design.
-   **Background and Typography:** Give the website its dark
    luxury-showroom appearance, with clear headings and readable text.
-   **Brand Cards (`.cv-brand-card`):** Use Flexbox to arrange the brand
    name, information and action link vertically and keep the content
    centred.
-   **Hover Effects:** When a visitor moves the pointer over a brand
    card, its background and border change, the card moves slightly
    upward and a shadow appears.
-   **Responsive Styling:** Media queries help the website layouts
    adjust to different screen sizes.

## 3. How the JavaScript Connects Everything

1.  **Explore Our Brands (`brands.html`):** JavaScript supports the
    brand-search feature and helps visitors find a brand. The brand
    cards provide navigation to the relevant brand collection.

2.  **Porsche (`porsche.html`):** The page uses the website's shared
    styling and navigation to present the selected brand and its
    available models.

3.  **What's Next -- New Arrivals (`new-arrivals.html`):** The page
    presents new and upcoming models. Its recommendation quiz provides
    an interactive way for visitors to explore car suggestions.

4.  **Shared Website Features:** The shared JavaScript supports common
    website elements and navigation so the pages remain connected with
    the rest of CarVault.

## 4. Main Purpose of My Pages

My three pages help visitors explore different car brands, learn about
Porsche and discover new or upcoming car models. Together, they make it
easier for visitors to move from exploring brands to viewing a specific
brand collection and discovering new arrivals.

------------------------------------------------------------------------

**Note:** This document is a presentation-friendly overview. Exact
JavaScript function names and detailed quiz logic should be checked
against the final source code before using those details in a viva.

