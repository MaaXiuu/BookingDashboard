# StayWatch MVP

## Open the demo on Windows

1. Right-click the ZIP and choose **Extract All**.
2. Open the extracted **StayWatch-MVP** folder.
3. Double-click **START_STAYWATCH_WINDOWS.bat**. You can also open **index.html** in Chrome or Edge.

The dashboard works offline. It uses the browser's Malaysia time-zone support, so no Python, tzdata installation, API key, or server is needed. Keep the extracted files together. Click **Reset demo** before each rehearsal to restore the three bookings and original templates. Demo changes live only in the browser. If browser storage is blocked, they last until the tab closes.

Isabella starts at **Simulated accepted**, Marcus at **Failed**, and Sofia at **Scheduled**. Marcus is an Agoda booking routed through Booking.com. Sofia is a Trip.com partner booking. This example shows the panel's key access issue: guest messaging may be unavailable for a partner booking. These are fictional scenarios, not claims about every Agoda or Trip.com booking. Sofia's instruction is simulated five minutes after reset while the dashboard is open, or when you reopen it after that time. Use **Send demo instruction** to demonstrate it immediately. The failed-send state is simulated, not a real OTA delivery result.

For Marcus, choose **Needs help** or **Preview demo follow-up** to open the in-browser conversation preview. It does not reach the guest. The alert shows the proposed next step: ask Booking.com Partner Support to relay the message. Where a host has an authorized Booking.com message channel, they can use it directly. **Guest confirmed** is a simulated host action and clears that guest's alert.

## 60-second pitch

*Click Reset demo before starting.*

“Hosts managing arrivals across booking channels need to know which guests might get stuck at check-in. StayWatch gives them one screen to see who's arriving, where they're staying, who their host is, and when they arrive in Malaysia time.

“Each property has a short instruction template. Sofia's instruction is scheduled, and I can simulate the send now.” *Click Send demo instruction for Sofia.* “The simulator accepted it. Guest confirmation is a separate step.

“Marcus's simulated send failed, and this partner booking has no direct guest messaging route in the demo. StayWatch makes the limitation clear and points the host to Booking.com Partner Support to ask about relaying a check-in note. The conversation preview is local simulation only. In a pilot, StayWatch would need authorized booking data and a permitted message route. We would first test with Booking.com connected reservations, then ask Booking.com how partner bookings should be handled.

“This prototype uses fictional bookings and runs entirely offline. We're asking for a small, authorized Booking.com pilot to test whether the workflow helps hosts catch check-in issues earlier.”

## Project notes

This is a separate rebuild of the local single-host workflow associated with port 8003. It keeps the three demo guests and Riverside Suites and adds a second fictional property to show how templates differ. The original project and its two SQLite files are in the separate backup. This MVP seeds its own browser-local demo database.

Run automated checks with Node.js using `node --test demo.test.cjs` from this folder. Node.js is needed only for the tests.

## Temporary follow-up preview

On Marcus's failed booking, click **Needs help** or **Preview demo follow-up**. The local conversation preview can be used to rehearse both sides. It is clearly labeled as simulated and does not contact the guest. The proposed real-world contact route is shown in the alert. A preview expires after 24 hours. Recording guest confirmation or resetting the demo closes it.

## Panel response

“You are right that StayWatch cannot claim cross-platform delivery without approved access. The MVP demonstrates the host workflow with fictional data. For a first test, we would use an authorized Booking.com integration or partner route, measure whether hosts spot and resolve failed check-in communication, and treat bookings without an approved guest contact route as escalation cases. We are asking for guidance on the approved route and a limited pilot, not claiming that access is already granted.”

