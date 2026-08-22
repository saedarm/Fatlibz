using System.Text.Json;
using System.Text.Json.Serialization;

var builder = WebApplication.CreateBuilder(args);

// Public API, same as the original (Access-Control-Allow-Origin: *)
builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
    p.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod()));

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

app.UseSwagger();
app.UseSwaggerUI();      // interactive docs at /swagger  (replaces api.html)
app.UseCors();
app.UseDefaultFiles();   // serves wwwroot/index.html at "/"
app.UseStaticFiles();

// Load the templates once at startup — they never change at runtime.
var jsonPath = Path.Combine(app.Environment.ContentRootPath, "templates.json");
var store = JsonSerializer.Deserialize<TemplateStore>(
                File.ReadAllText(jsonPath),
                new JsonSerializerOptions { PropertyNameCaseInsensitive = true })
            ?? new TemplateStore(new());
var templates = store.Templates;

// GET /api/random?minlength=&maxlength=
// Returns one random template whose number of blanks is within [minlength, maxlength].
app.MapGet("/api/random", (int? minlength, int? maxlength) =>
    {
        var min = minlength ?? 0;
        var max = maxlength ?? 100;
        if (max < min) (min, max) = (max, min); // tolerate swapped range, like the original

        var matches = templates
            .Where(t => t.Blanks.Count >= min && t.Blanks.Count <= max)
            .ToList();

        if (matches.Count == 0)
            return Results.Json(new { error = "Invalid length range - No templates exist" });

        return Results.Json(matches[Random.Shared.Next(matches.Count)]);
    })
    .WithName("GetRandomTemplate");

app.Run();

// --- Models -------------------------------------------------------------
// value[] mixes strings with a trailing 0, so it's kept as raw JSON elements
// to preserve the exact API contract on the way back out.
record Template(
    [property: JsonPropertyName("title")]  string Title,
    [property: JsonPropertyName("blanks")] List<string> Blanks,
    [property: JsonPropertyName("value")]  List<JsonElement> Value);

record TemplateStore(
    [property: JsonPropertyName("templates")] List<Template> Templates);
