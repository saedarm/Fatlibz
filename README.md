# MadLibz

Modernized from the original [web.py](https://github.com/HermanFassett/madlibz) app.
ASP.NET Core Minimal API + a static vanilla-JS frontend. One project, no database.

## Run

```bash
dotnet run
```

Then open the printed URL (e.g. `http://localhost:5000`).

- `/` — the game (Play / Saved / API in the header)
- `/api/random?minlength=&maxlength=` — random template, optionally filtered by blank count
- `/swagger` — interactive API docs (auto-generated; replaces the old hand-written page)

### Saved libs

Completed libs are saved to a local SQLite file (`madlibz.db`, created on first run,
git-ignored). Data layer is raw `Microsoft.Data.Sqlite` — one table, no ORM.

- `GET    /api/libs` — all saved libs, newest first
- `POST   /api/libs` — save one; body `{ "title": "...", "story": "..." }`
- `DELETE /api/libs/{id}` — delete one

## Notes

- Targets `net10.0` (needs the .NET 10 SDK). Swashbuckle runs fine on 10; if you'd rather
  use the current idiom you can drop it for the built-in `Microsoft.AspNetCore.OpenApi`
  (`AddOpenApi()` / `MapOpenApi()`) plus a UI package like `Scalar.AspNetCore`.
- `templates.json` is the original data, untouched — the `/api/random` response contract
  (including the trailing `0` sentinel in `value[]`) is preserved.
