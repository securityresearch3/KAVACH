# Insurance data — schema (ready for Firebase)

Today the data lives on this computer (IndexedDB, database `kavach`). When you connect Firebase,
replace the 6 "STORE API" functions in `insuranceStore.js` with Firestore calls. Nothing else changes.

## Firestore layout (suggested)

```
users/{uid}/policies/{policyId}
  insurer        string   e.g. "Star Health"
  planName       string   e.g. "Family Health Optima"
  policyNumber   string
  tpa            string   (if a TPA handles cashless claims)
  helpline       string   cashless / claims helpline number
  validTill      string   "2027-03-31"
  members        string[] people covered, e.g. ["Prafull", "Shreya"]
  networkCount   number   rows in the imported list
  networkUpdated number   timestamp of last import

users/{uid}/policies/{policyId}/network/{rowId}
  name, address, city, district, state, pincode, phone, type   string
  lat, lon                                                      number | null
```

Each family member can have their own policy; a policy can also cover several people (floater).

## Importing an insurer's list

Insurers share the cashless (network) hospital list as Excel, CSV or PDF on their website or app.
1. Open the Excel file and use **Save As → CSV**. (For a PDF list, copy the table into Excel first.)
2. In Kavach, open **Mediclaim**, pick the policy, click **Import list**, choose the CSV.
3. Kavach finds the header row and guesses the columns (hospital name, address, city, PIN code, phone…).
   Check the guesses, fix any column, then save. Importing again replaces the old list.

## Firestore rules (sketch)

```
match /users/{uid}/{document=**} {
  allow read, write: if request.auth != null && request.auth.uid == uid;
}
```

Policy numbers are personal: keep the rules above so only the signed-in owner can read them.
