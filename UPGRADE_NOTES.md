# Operations upgrade notes

## Added modules
- Driver management: driver contact, licence number, licence expiry and active status.
- Vehicle assignment: assign a driver to a vehicle and record assignment/return times.
- Trip management: origin, destination, driver, vehicle, times, odometer and trip status.
- Vehicle inspection: brakes, tyres, lights, engine, battery, notes and pass/repair outcome.
- Fuel management: litres, price/litre, total cost, odometer and fuel station.
- Expense tracking: category, amount, date, description and payment method.
- Invoice management: invoice number, vendor, issue/due dates, amount and payment status.
- Cost analytics: aggregate fuel spend, other expenses, invoice value, fuel volume, trip count and inspection count.

## Existing data
The SQL migration only adds an ownership column and new tables. It does not drop existing tables or records. Make a database backup before running migrations. Existing vehicle rows without an owner remain admin-visible; assign legacy rows to the correct account manually after confirming ownership.

## Important deployment limitations
This is an extension of the supplied development application. The password-reset implementation currently prints the one-time code to the backend console unless an email-delivery integration is completed. Do not expose development reset codes or credentials publicly. Review the existing authentication/session implementation, configure HTTPS and mail delivery, and perform security and integration testing before production use.
