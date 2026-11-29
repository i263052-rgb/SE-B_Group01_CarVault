/**
 * CarVault — Page 6: Book a Test Drive
 * Handles vehicle selection, URL pre-selection (?car=...), field validation,
 * practical duplicate-booking prevention, a review step before confirmation,
 * localStorage persistence, and saved booking management.
 */

(function () {
  "use strict";

  var BOOKINGS_STORAGE_KEY = "carvault_test_drive_bookings";
  var MAX_BOOKING_DAYS_AHEAD = 365;

  var TIME_SLOTS = [
    { value: "10:00", label: "10:00 AM" },
    { value: "11:30", label: "11:30 AM" },
    { value: "13:00", label: "01:00 PM" },
    { value: "14:30", label: "02:30 PM" },
    { value: "16:00", label: "04:00 PM" },
    { value: "17:30", label: "05:30 PM" }
  ];

  var dataApi = window.CarVaultData;
  var sharedApi = window.CarVaultShared;
  var cars = dataApi && Array.isArray(dataApi.CARS) ? dataApi.CARS : [];

  // DOM Elements
  var formStage = document.getElementById("bookingFormStage");
  var reviewStage = document.getElementById("bookingReviewStage");
  var confirmStage = document.getElementById("bookingConfirmStage");

  var formHeading = document.getElementById("bookingFormHeading");
  var reviewHeading = document.getElementById("bookingReviewHeading");
  var confirmHeading = document.getElementById("bookingConfirmHeading");

  var form = document.getElementById("testDriveForm");
  var vehicleSelect = document.getElementById("vehicleSelect");
  var vehicleSelectMeta = document.getElementById("vehicleSelectMeta");
  var nameInput = document.getElementById("customerName");
  var emailInput = document.getElementById("customerEmail");
  var phoneInput = document.getElementById("customerPhone");
  var dateInput = document.getElementById("preferredDate");
  var preferredDateMeta = document.getElementById("preferredDateMeta");
  var timeSelect = document.getElementById("preferredTime");
  var slotAvailabilityNote = document.getElementById("slotAvailabilityNote");
  var notesInput = document.getElementById("conciergeNotes");
  var resetFormBtn = document.getElementById("resetFormBtn");

  var bookingErrorBanner = document.getElementById("bookingErrorBanner");
  var bookingErrorText = document.getElementById("bookingErrorText");
  var reviewErrorBanner = document.getElementById("reviewErrorBanner");
  var reviewErrorText = document.getElementById("reviewErrorText");

  var editBookingBtn = document.getElementById("editBookingBtn");
  var confirmBookingBtn = document.getElementById("confirmBookingBtn");
  var newBookingBtn = document.getElementById("newBookingBtn");

  // Preview Sidebar Elements
  var previewEmptyState = document.getElementById("previewEmptyState");
  var previewCarCard = document.getElementById("previewCarCard");
  var previewCarImg = document.getElementById("previewCarImg");
  var previewCarStatus = document.getElementById("previewCarStatus");
  var previewCarBrand = document.getElementById("previewCarBrand");
  var previewCarName = document.getElementById("previewCarName");
  var previewCarPrice = document.getElementById("previewCarPrice");
  var previewCarSpecs = document.getElementById("previewCarSpecs");
  var previewArrivalNote = document.getElementById("previewArrivalNote");
  var previewFinanceLink = document.getElementById("previewFinanceLink");
  var previewCompareLink = document.getElementById("previewCompareLink");

  // Review Elements
  var reviewCarImg = document.getElementById("reviewCarImg");
  var reviewCarBrand = document.getElementById("reviewCarBrand");
  var reviewCarName = document.getElementById("reviewCarName");
  var reviewCarMeta = document.getElementById("reviewCarMeta");
  var reviewCustomerName = document.getElementById("reviewCustomerName");
  var reviewCustomerPhone = document.getElementById("reviewCustomerPhone");
  var reviewCustomerEmail = document.getElementById("reviewCustomerEmail");
  var reviewSchedule = document.getElementById("reviewSchedule");
  var reviewNotesCell = document.getElementById("reviewNotesCell");
  var reviewNotes = document.getElementById("reviewNotes");

  // Confirmation Elements
  var confirmSummaryText = document.getElementById("confirmSummaryText");
  var confirmRefCode = document.getElementById("confirmRefCode");
  var confirmVehicle = document.getElementById("confirmVehicle");
  var confirmSchedule = document.getElementById("confirmSchedule");
  var confirmClient = document.getElementById("confirmClient");
  var confirmContact = document.getElementById("confirmContact");
  var confirmFinanceLink = document.getElementById("confirmFinanceLink");

  // Saved Bookings Elements
  var savedBookingsCount = document.getElementById("savedBookingsCount");
  var clearAllBookingsBtn = document.getElementById("clearAllBookingsBtn");
  var savedBookingsContainer = document.getElementById("savedBookingsContainer");

  if (!form || !vehicleSelect || !nameInput || !emailInput || !phoneInput || !dateInput || !timeSelect) {
    return;
  }

  var pendingDraft = null;
  var hasAttemptedSubmit = false;

  var fieldConfigs = {
    vehicleId: {
      input: vehicleSelect,
      errorEl: document.getElementById("vehicleSelectError")
    },
    customerName: {
      input: nameInput,
      errorEl: document.getElementById("customerNameError")
    },
    customerEmail: {
      input: emailInput,
      errorEl: document.getElementById("customerEmailError")
    },
    customerPhone: {
      input: phoneInput,
      errorEl: document.getElementById("customerPhoneError")
    },
    preferredDate: {
      input: dateInput,
      errorEl: document.getElementById("preferredDateError")
    },
    preferredTime: {
      input: timeSelect,
      errorEl: document.getElementById("preferredTimeError")
    }
  };

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatPrice(amount) {
    if (dataApi && typeof dataApi.formatPKR === "function") {
      return dataApi.formatPKR(amount);
    }
    return "PKR " + Number(amount || 0).toLocaleString("en-US");
  }

  function findCarById(carId) {
    for (var i = 0; i < cars.length; i += 1) {
      if (cars[i].id === carId) {
        return cars[i];
      }
    }
    return null;
  }

  function getBookings() {
    var list;
    if (sharedApi && typeof sharedApi.safeGetStorage === "function") {
      list = sharedApi.safeGetStorage(BOOKINGS_STORAGE_KEY, []);
    } else {
      try {
        var raw = window.localStorage.getItem(BOOKINGS_STORAGE_KEY);
        list = raw ? JSON.parse(raw) : [];
      } catch (err) {
        list = [];
      }
    }
    return Array.isArray(list) ? list : [];
  }

  function saveBookings(bookings) {
    if (sharedApi && typeof sharedApi.safeSetStorage === "function") {
      return sharedApi.safeSetStorage(BOOKINGS_STORAGE_KEY, bookings);
    }
    try {
      window.localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings));
      return true;
    } catch (err) {
      return false;
    }
  }

  function toLocalIsoDate(dateObj) {
    var year = dateObj.getFullYear();
    var month = String(dateObj.getMonth() + 1).padStart(2, "0");
    var day = String(dateObj.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
  }

  function getTodayLocal() {
    var now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function getTomorrowIsoDate() {
    var tomorrow = getTodayLocal();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return toLocalIsoDate(tomorrow);
  }

  function getMaxBookingIsoDate() {
    var maxDate = getTodayLocal();
    maxDate.setDate(maxDate.getDate() + MAX_BOOKING_DAYS_AHEAD);
    return toLocalIsoDate(maxDate);
  }

  function parseStrictIsoDate(isoStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) {
      return null;
    }
    var parts = isoStr.split("-");
    var year = Number(parts[0]);
    var month = Number(parts[1]);
    var day = Number(parts[2]);
    var candidate = new Date(year, month - 1, day);

    if (
      candidate.getFullYear() !== year ||
      candidate.getMonth() !== month - 1 ||
      candidate.getDate() !== day
    ) {
      return null;
    }
    return candidate;
  }

  function formatDisplayDate(isoStr) {
    var dateObj = parseStrictIsoDate(isoStr);
    if (!dateObj) {
      return isoStr;
    }
    return dateObj.toLocaleDateString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  }

  function getTimeSlotLabel(slotValue) {
    for (var i = 0; i < TIME_SLOTS.length; i += 1) {
      if (TIME_SLOTS[i].value === slotValue) {
        return TIME_SLOTS[i].label;
      }
    }
    return slotValue;
  }

  function normalizePhoneDigits(phone) {
    return String(phone || "").replace(/\D/g, "");
  }

  function normalizeEmail(email) {
    return String(email || "").trim().toLowerCase();
  }

  function setDateBounds() {
    var minIso = getTomorrowIsoDate();
    var maxIso = getMaxBookingIsoDate();
    dateInput.setAttribute("min", minIso);
    dateInput.setAttribute("max", maxIso);
  }

  function populateVehicleSelect() {
    vehicleSelect.innerHTML = "";

    var placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Choose a vehicle from CarVault...";
    vehicleSelect.appendChild(placeholder);

    cars.forEach(function (car) {
      var option = document.createElement("option");
      option.value = car.id;
      option.textContent =
        car.brandName + " " + car.name + " (" + car.status + ") — " + formatPrice(car.pricePKR);
      vehicleSelect.appendChild(option);
    });
  }

  function updateVehiclePreview(carId) {
    var car = findCarById(carId);
    if (!car) {
      previewEmptyState.classList.remove("is-hidden");
      previewCarCard.classList.add("is-hidden");
      vehicleSelectMeta.textContent = "Showroom Fleet";
      return;
    }

    previewEmptyState.classList.add("is-hidden");
    previewCarCard.classList.remove("is-hidden");

    previewCarImg.src = car.image;
    previewCarImg.alt = car.brandName + " " + car.name;
    previewCarStatus.textContent = car.status;
    previewCarBrand.textContent = car.brandName + " · " + car.category;
    previewCarName.textContent = car.name;
    previewCarPrice.textContent = formatPrice(car.pricePKR);
    previewCarSpecs.textContent = car.specs;
    vehicleSelectMeta.textContent = car.brandName;

    if (car.status === "Coming Soon" && car.arrivalLabel) {
      previewArrivalNote.textContent =
        "Priority Preview: Scheduled showroom arrival is " +
        car.arrivalLabel +
        ". Your concierge will confirm exact handover availability.";
      previewArrivalNote.classList.add("is-visible");
    } else {
      previewArrivalNote.textContent = "";
      previewArrivalNote.classList.remove("is-visible");
    }

    previewFinanceLink.href = "finance.html?car=" + encodeURIComponent(car.id);
    previewCompareLink.href = "compare.html?car=" + encodeURIComponent(car.id);
  }

  function updateTimeSlotAvailability() {
    var selectedCarId = vehicleSelect.value;
    var selectedDate = dateInput.value;
    var bookings = getBookings();
    var bookedSlots = {};

    if (selectedCarId && selectedDate) {
      bookings.forEach(function (booking) {
        if (booking.carId === selectedCarId && booking.preferredDate === selectedDate) {
          bookedSlots[booking.preferredTime] = true;
        }
      });
    }

    var bookedCount = 0;
    Array.prototype.forEach.call(timeSelect.options, function (option) {
      if (!option.value) {
        return;
      }
      var baseLabel = getTimeSlotLabel(option.value);
      var isTaken = Boolean(bookedSlots[option.value]);
      option.disabled = isTaken;
      option.textContent = isTaken ? baseLabel + " — Reserved" : baseLabel;
      if (isTaken) {
        bookedCount += 1;
      }
    });

    if (timeSelect.value && bookedSlots[timeSelect.value]) {
      timeSelect.value = "";
    }

    if (bookedCount > 0 && selectedCarId && selectedDate) {
      var car = findCarById(selectedCarId);
      var carLabel = car ? car.name : "this vehicle";
      slotAvailabilityNote.textContent =
        bookedCount +
        (bookedCount === 1 ? " slot is" : " slots are") +
        " already reserved for " +
        carLabel +
        " on " +
        formatDisplayDate(selectedDate) +
        ".";
      slotAvailabilityNote.classList.add("is-visible");
    } else {
      slotAvailabilityNote.textContent = "";
      slotAvailabilityNote.classList.remove("is-visible");
    }
  }

  function clearFieldError(key) {
    var cfg = fieldConfigs[key];
    if (!cfg) {
      return;
    }
    cfg.input.classList.remove("is-invalid");
    cfg.input.removeAttribute("aria-invalid");
    if (cfg.errorEl) {
      cfg.errorEl.textContent = "";
      cfg.errorEl.classList.remove("is-visible");
    }
  }

  function clearAllErrors() {
    Object.keys(fieldConfigs).forEach(clearFieldError);
    bookingErrorText.textContent = "";
    bookingErrorBanner.classList.remove("is-visible");
    reviewErrorText.textContent = "";
    reviewErrorBanner.classList.remove("is-visible");
  }

  function setFieldError(key, message) {
    var cfg = fieldConfigs[key];
    if (!cfg) {
      return;
    }
    cfg.input.classList.add("is-invalid");
    cfg.input.setAttribute("aria-invalid", "true");
    if (cfg.errorEl) {
      cfg.errorEl.textContent = message;
      cfg.errorEl.classList.add("is-visible");
    }
  }

  function checkDuplicateBooking(candidate) {
    var bookings = getBookings();
    var normEmail = normalizeEmail(candidate.customerEmail);
    var normPhone = normalizePhoneDigits(candidate.customerPhone);

    for (var i = 0; i < bookings.length; i += 1) {
      var existing = bookings[i];
      if (existing.carId !== candidate.carId || existing.preferredDate !== candidate.preferredDate) {
        continue;
      }

      if (existing.preferredTime === candidate.preferredTime) {
        return {
          isDuplicate: true,
          fieldKey: "preferredTime",
          message:
            "This time slot (" +
            getTimeSlotLabel(candidate.preferredTime) +
            ") on " +
            formatDisplayDate(candidate.preferredDate) +
            " is already booked for " +
            candidate.carDisplayName +
            ". Please select another time or date."
        };
      }

      var sameEmail = normalizeEmail(existing.customerEmail) === normEmail;
      var samePhone = normPhone && normalizePhoneDigits(existing.customerPhone) === normPhone;

      if (sameEmail || samePhone) {
        return {
          isDuplicate: true,
          fieldKey: "preferredDate",
          message:
            "You already have a reservation for " +
            candidate.carDisplayName +
            " on " +
            formatDisplayDate(candidate.preferredDate) +
            " (Ref: " +
            existing.referenceCode +
            "). Choose a different vehicle or date."
        };
      }
    }

    return { isDuplicate: false };
  }

  function validateFormValues() {
    var errors = {};

    var vehicleId = vehicleSelect.value.trim();
    var car = findCarById(vehicleId);
    if (!vehicleId || !car) {
      errors.vehicleId = "Please select a vehicle for your test drive.";
    }

    var rawName = nameInput.value.trim();
    if (!rawName) {
      errors.customerName = "Full name is required.";
    } else if (rawName.length < 2) {
      errors.customerName = "Please enter at least 2 characters for your full name.";
    } else if (!/[A-Za-z]/.test(rawName)) {
      errors.customerName = "Full name must contain alphabetic characters.";
    }

    var rawEmail = emailInput.value.trim();
    var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!rawEmail) {
      errors.customerEmail = "Email address is required.";
    } else if (!emailPattern.test(rawEmail)) {
      errors.customerEmail = "Please enter a valid email address (e.g. name@domain.com).";
    }

    var rawPhone = phoneInput.value.trim();
    var phoneDigits = normalizePhoneDigits(rawPhone);
    if (!rawPhone) {
      errors.customerPhone = "Phone number is required.";
    } else if (!/^[+\d\s()-]+$/.test(rawPhone)) {
      errors.customerPhone = "Phone number may only contain digits, spaces, +, -, and parentheses.";
    } else if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      errors.customerPhone = "Please enter a valid phone number with 10 to 15 digits.";
    }

    var rawDate = dateInput.value.trim();
    var parsedDate = parseStrictIsoDate(rawDate);
    var today = getTodayLocal();
    var maxDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + MAX_BOOKING_DAYS_AHEAD);

    if (!rawDate) {
      errors.preferredDate = "Please choose a preferred appointment date.";
    } else if (!parsedDate) {
      errors.preferredDate = "Please enter a valid calendar date.";
    } else if (parsedDate <= today) {
      errors.preferredDate = "Preferred date must be in the future (tomorrow or later).";
    } else if (parsedDate > maxDate) {
      errors.preferredDate = "Bookings can be scheduled up to 12 months in advance.";
    }

    var rawTime = timeSelect.value.trim();
    var validSlot = TIME_SLOTS.some(function (slot) {
      return slot.value === rawTime;
    });
    if (!rawTime || !validSlot) {
      errors.preferredTime = "Please choose an available showroom time slot.";
    }

    var errorKeys = Object.keys(errors);
    if (errorKeys.length > 0) {
      return {
        valid: false,
        errors: errors,
        firstErrorKey: errorKeys[0]
      };
    }

    var draft = {
      carId: car.id,
      carBrand: car.brandName,
      carName: car.name,
      carDisplayName: car.brandName + " " + car.name,
      carImage: car.image,
      carPricePKR: car.pricePKR,
      carStatus: car.status,
      carSpecs: car.specs,
      customerName: rawName,
      customerEmail: rawEmail,
      customerPhone: rawPhone,
      preferredDate: rawDate,
      preferredTime: rawTime,
      conciergeNotes: notesInput ? notesInput.value.trim() : ""
    };

    var duplicateCheck = checkDuplicateBooking(draft);
    if (duplicateCheck.isDuplicate) {
      errors[duplicateCheck.fieldKey] = duplicateCheck.message;
      return {
        valid: false,
        errors: errors,
        firstErrorKey: duplicateCheck.fieldKey,
        duplicateMessage: duplicateCheck.message
      };
    }

    return {
      valid: true,
      draft: draft
    };
  }

  function setStage(stageName, moveFocus) {
    formStage.classList.toggle("is-hidden", stageName !== "form");
    reviewStage.classList.toggle("is-hidden", stageName !== "review");
    confirmStage.classList.toggle("is-hidden", stageName !== "confirm");

    var order = ["form", "review", "confirm"];
    var targetIndex = order.indexOf(stageName);

    document.querySelectorAll("[data-step-indicator]").forEach(function (stepEl) {
      var stepName = stepEl.getAttribute("data-step-indicator");
      var idx = order.indexOf(stepName);
      stepEl.classList.toggle("is-active", idx === targetIndex);
      stepEl.classList.toggle("is-completed", idx < targetIndex);
    });

    if (moveFocus) {
      if (stageName === "form" && formHeading) {
        formHeading.focus();
      } else if (stageName === "review" && reviewHeading) {
        reviewHeading.focus();
      } else if (stageName === "confirm" && confirmHeading) {
        confirmHeading.focus();
      }
    }
  }

  function renderReviewStage(draft) {
    reviewCarImg.src = draft.carImage;
    reviewCarImg.alt = draft.carDisplayName;
    reviewCarBrand.textContent = draft.carBrand + " · " + draft.carStatus;
    reviewCarName.textContent = draft.carName;
    reviewCarMeta.textContent = formatPrice(draft.carPricePKR) + " · " + draft.carSpecs;

    reviewCustomerName.textContent = draft.customerName;
    reviewCustomerPhone.textContent = draft.customerPhone;
    reviewCustomerEmail.textContent = draft.customerEmail;
    reviewSchedule.textContent =
      formatDisplayDate(draft.preferredDate) + " at " + getTimeSlotLabel(draft.preferredTime);

    if (draft.conciergeNotes) {
      reviewNotes.textContent = draft.conciergeNotes;
      reviewNotesCell.classList.remove("is-hidden");
    } else {
      reviewNotes.textContent = "";
      reviewNotesCell.classList.add("is-hidden");
    }

    reviewErrorText.textContent = "";
    reviewErrorBanner.classList.remove("is-visible");
  }

  function generateReferenceCode() {
    var randomBlock = Math.floor(100000 + Math.random() * 900000);
    return "CV-TD-" + randomBlock;
  }

  function renderConfirmationStage(booking) {
    confirmSummaryText.textContent =
      "Thank you, " +
      booking.customerName +
      ". Our concierge team has reserved your private session for the " +
      booking.carDisplayName +
      ".";
    confirmRefCode.textContent = booking.referenceCode;
    confirmVehicle.textContent = booking.carDisplayName;
    confirmSchedule.textContent =
      formatDisplayDate(booking.preferredDate) + " at " + getTimeSlotLabel(booking.preferredTime);
    confirmClient.textContent = booking.customerName;
    confirmContact.textContent = booking.customerEmail + " · " + booking.customerPhone;
    confirmFinanceLink.href = "finance.html?car=" + encodeURIComponent(booking.carId);
  }

  function renderSavedBookings() {
    var bookings = getBookings();
    var count = bookings.length;

    savedBookingsCount.textContent = count === 1 ? "1 Booking" : count + " Bookings";
    clearAllBookingsBtn.hidden = count === 0;

    if (count === 0) {
      savedBookingsContainer.innerHTML =
        '<div class="cv-bookings-empty">' +
          "No test drive reservations saved yet. Complete the booking flow above to schedule your first appointment." +
        "</div>";
      return;
    }

    var sorted = bookings.slice().sort(function (a, b) {
      return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });

    savedBookingsContainer.innerHTML =
      '<div class="cv-bookings-grid">' +
      sorted
        .map(function (booking) {
          var notesHtml = booking.conciergeNotes
            ? '<div><strong>Preferences</strong>' + escapeHtml(booking.conciergeNotes) + "</div>"
            : "";

          return (
            '<article class="cv-booking-card">' +
              '<div class="cv-booking-card-top">' +
                "<div>" +
                  '<div class="cv-booking-ref">' + escapeHtml(booking.referenceCode) + "</div>" +
                  '<h3 class="cv-booking-car">' + escapeHtml(booking.carDisplayName) + "</h3>" +
                "</div>" +
                '<button type="button" class="cv-btn-danger-ghost" data-cancel-booking="' +
                escapeHtml(booking.id) +
                '" aria-label="Cancel booking ' +
                escapeHtml(booking.referenceCode) +
                '">Cancel</button>' +
              "</div>" +
              '<div class="cv-booking-meta">' +
                "<div><strong>Date &amp; Time</strong>" +
                  escapeHtml(formatDisplayDate(booking.preferredDate)) +
                  " &middot; " +
                  escapeHtml(getTimeSlotLabel(booking.preferredTime)) +
                "</div>" +
                "<div><strong>Client</strong>" + escapeHtml(booking.customerName) + "</div>" +
                "<div><strong>Email</strong>" + escapeHtml(booking.customerEmail) + "</div>" +
                "<div><strong>Phone</strong>" + escapeHtml(booking.customerPhone) + "</div>" +
                notesHtml +
              "</div>" +
            "</article>"
          );
        })
        .join("") +
      "</div>";
  }

  function resetBookingForm() {
    form.reset();
    pendingDraft = null;
    hasAttemptedSubmit = false;
    clearAllErrors();
    setDateBounds();
    preferredDateMeta.textContent = "Future date";
    updateVehiclePreview("");
    updateTimeSlotAvailability();
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    hasAttemptedSubmit = true;
    clearAllErrors();

    var validation = validateFormValues();
    if (!validation.valid) {
      Object.keys(validation.errors).forEach(function (key) {
        setFieldError(key, validation.errors[key]);
      });

      var errorCount = Object.keys(validation.errors).length;
      bookingErrorText.textContent =
        validation.duplicateMessage ||
        (errorCount === 1
          ? validation.errors[validation.firstErrorKey]
          : "Please correct the " + errorCount + " highlighted fields before reviewing your booking.");
      bookingErrorBanner.classList.add("is-visible");

      if (fieldConfigs[validation.firstErrorKey]) {
        fieldConfigs[validation.firstErrorKey].input.focus();
      }
      return;
    }

    pendingDraft = validation.draft;
    renderReviewStage(pendingDraft);
    setStage("review", true);
  }

  function handleConfirmBooking() {
    if (!pendingDraft) {
      setStage("form", true);
      return;
    }

    // Re-check duplicates in case another tab booked the same slot while reviewing
    var duplicateCheck = checkDuplicateBooking(pendingDraft);
    if (duplicateCheck.isDuplicate) {
      reviewErrorText.textContent = duplicateCheck.message;
      reviewErrorBanner.classList.add("is-visible");
      return;
    }

    var confirmedBooking = {
      id: "td_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      referenceCode: generateReferenceCode(),
      carId: pendingDraft.carId,
      carBrand: pendingDraft.carBrand,
      carName: pendingDraft.carName,
      carDisplayName: pendingDraft.carDisplayName,
      carImage: pendingDraft.carImage,
      carPricePKR: pendingDraft.carPricePKR,
      customerName: pendingDraft.customerName,
      customerEmail: pendingDraft.customerEmail,
      customerPhone: pendingDraft.customerPhone,
      preferredDate: pendingDraft.preferredDate,
      preferredTime: pendingDraft.preferredTime,
      conciergeNotes: pendingDraft.conciergeNotes,
      createdAt: new Date().toISOString()
    };

    var bookings = getBookings();
    bookings.push(confirmedBooking);

    if (!saveBookings(bookings)) {
      reviewErrorText.textContent =
        "Unable to save booking to browser storage. Please ensure localStorage is enabled and try again.";
      reviewErrorBanner.classList.add("is-visible");
      return;
    }

    renderConfirmationStage(confirmedBooking);
    renderSavedBookings();
    updateTimeSlotAvailability();
    pendingDraft = null;
    setStage("confirm", true);
  }

  function applyQueryPreselection() {
    var params = new URLSearchParams(window.location.search);
    var requestedCarId = params.get("car");
    if (requestedCarId && findCarById(requestedCarId)) {
      vehicleSelect.value = requestedCarId;
      updateVehiclePreview(requestedCarId);
    } else {
      updateVehiclePreview("");
    }
  }

  function init() {
    setDateBounds();
    populateVehicleSelect();
    applyQueryPreselection();
    updateTimeSlotAvailability();
    renderSavedBookings();
    setStage("form", false);
  }

  // Event Listeners
  form.addEventListener("submit", handleFormSubmit);

  vehicleSelect.addEventListener("change", function () {
    updateVehiclePreview(vehicleSelect.value);
    updateTimeSlotAvailability();
    if (hasAttemptedSubmit) {
      clearFieldError("vehicleId");
      clearFieldError("preferredTime");
    }
  });

  dateInput.addEventListener("change", function () {
    preferredDateMeta.textContent = dateInput.value ? formatDisplayDate(dateInput.value) : "Future date";
    updateTimeSlotAvailability();
    if (hasAttemptedSubmit) {
      clearFieldError("preferredDate");
      clearFieldError("preferredTime");
    }
  });

  [nameInput, emailInput, phoneInput, timeSelect].forEach(function (el) {
    el.addEventListener("input", function () {
      if (!hasAttemptedSubmit) {
        return;
      }
      var matchingKey = Object.keys(fieldConfigs).find(function (key) {
        return fieldConfigs[key].input === el;
      });
      if (matchingKey) {
        clearFieldError(matchingKey);
      }
      bookingErrorBanner.classList.remove("is-visible");
    });

    el.addEventListener("change", function () {
      if (!hasAttemptedSubmit) {
        return;
      }
      var matchingKey = Object.keys(fieldConfigs).find(function (key) {
        return fieldConfigs[key].input === el;
      });
      if (matchingKey) {
        clearFieldError(matchingKey);
      }
      bookingErrorBanner.classList.remove("is-visible");
    });
  });

  if (resetFormBtn) {
    resetFormBtn.addEventListener("click", resetBookingForm);
  }

  if (editBookingBtn) {
    editBookingBtn.addEventListener("click", function () {
      reviewErrorBanner.classList.remove("is-visible");
      setStage("form", true);
    });
  }

  if (confirmBookingBtn) {
    confirmBookingBtn.addEventListener("click", handleConfirmBooking);
  }

  if (newBookingBtn) {
    newBookingBtn.addEventListener("click", function () {
      resetBookingForm();
      setStage("form", true);
    });
  }

  if (savedBookingsContainer) {
    savedBookingsContainer.addEventListener("click", function (event) {
      var cancelBtn = event.target.closest("[data-cancel-booking]");
      if (!cancelBtn) {
        return;
      }
      var bookingId = cancelBtn.getAttribute("data-cancel-booking");
      var remaining = getBookings().filter(function (booking) {
        return booking.id !== bookingId;
      });
      saveBookings(remaining);
      renderSavedBookings();
      updateTimeSlotAvailability();
    });
  }

  if (clearAllBookingsBtn) {
    clearAllBookingsBtn.addEventListener("click", function () {
      saveBookings([]);
      renderSavedBookings();
      updateTimeSlotAvailability();
    });
  }

  init();
})();
