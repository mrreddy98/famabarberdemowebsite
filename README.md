# Fama Barber Shop demo website

A one-page website for a barber shop, built with plain HTML, CSS and JavaScript.

**Live site:** https://famabarberdemowebsite.vercel.app

## What it does

- Shows whether the shop is open now, using the shop's own time zone
- Checks bookings against opening hours, then creates a calendar file with an optional reminder
- Fills in the booking form when a visitor chooses a monthly plan
- Keeps a shopping cart between visits
- Suggests a cut for the visitor's face shape
- Takes reviews and shows them safely as plain text
- Works on phones, by keyboard and with reduced motion

This is a demo with no server. Bookings are not sent anywhere, there is no checkout, and the cart and reviews are saved only in the visitor's browser.

## Run it

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000

## Files

- `index.html`: the page
- `css/style.css`: the styles
- `js/script.js`: booking, cart, reviews and other features
- `assets/`: images, video, icons and fonts

## Credits

The fonts are Big Shoulders Display and Urbanist, both under the SIL Open Font License. Product names and payment logos belong to their owners.
