# MEDI-PROFILE — System Architecture

## High-Level Architecture

```
+---------------------------+        +---------------------------+
|   React Web App (Vite)    |        |  Android App (Expo RN)    |
|  4 Role Portals + Public  |        | SecureStore + Expo Camera |
+-------------+-------------+        +-------------+-------------+
              | HTTPS / REST (Bearer JWT)          |
              +-----------------+------------------+
                                v
               +--------------------------------+
               |   Node.js + Express REST API   |
               | - Security Headers & CORS      |
               | - NoSQL Operator Sanitizer     |
               | - Rate Limiting                |
               | - JWT Auth + Revocation List   |
               | - RBAC + Consent Verifier      |
               | - Private File Upload Vault    |
               +----------------+---------------+
                                |
           +--------------------+--------------------+
           v                                         v
+---------------------+                 +-------------------------+
| MongoDB (Mongoose)  |   (Fallback)    | Persistent Local Store  |
| 14+ Indexed Schemas |<--------------->| data/mediprofile-store  |
+---------------------+                 +-------------------------+
```

## Key Architectural Decisions
1. **Server-Authoritative Authorization**: Hiding UI buttons is never treated as security. Every patient record, prescription, and private file download re-verifies JWT validity, user role, account status, and active category-scoped consent on the server.
2. **In-Memory Web JWT + SecureStore Mobile JWT**: Web clients keep JWTs in React memory (never `localStorage`) to protect against XSS token theft; Android stores JWTs in hardware-backed Expo SecureStore.
3. **Zero Unrestricted Medi-ID Lookup**: Searching a Medi-ID returns only identity confirmation and consent state—never clinical history.
4. **FHIR-Aligned Domain Metadata**: Clinical entities tag HL7 FHIR resource types (`Condition`, `Procedure`, `Encounter`, `MedicationRequest`, `DiagnosticReport`, `AllergyIntolerance`, `Immunization`) to enable clean interoperability extensions.
