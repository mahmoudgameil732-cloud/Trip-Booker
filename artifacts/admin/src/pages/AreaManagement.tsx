const AREAS = [
  { id: 1, name: "Greater Cairo", cities: ["Cairo", "Giza", "Helwan"], stations: 3 },
  { id: 2, name: "Alexandria Governorate", cities: ["Alexandria"], stations: 1 },
  { id: 3, name: "Nile Delta North", cities: ["Tanta", "Mansoura"], stations: 2 },
  { id: 4, name: "Suez Canal Zone", cities: ["Port Said", "Suez"], stations: 2 },
  { id: 5, name: "Upper Egypt", cities: ["Luxor", "Aswan"], stations: 2 },
];

export default function AreaManagement() {
  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Area Management</div>
          <div className="page-subtitle">{AREAS.length} operational areas</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
        {AREAS.map(area => (
          <div key={area.id} className="card" style={{ padding: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
              <div style={{ width: 44, height: 44, background: "#ede9fe", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <span className="material-symbols-outlined" style={{ color: "#7c3aed", fontSize: 22 }}>map</span>
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{area.name}</div>
                <div style={{ fontSize: 12, color: "var(--muted-foreground)" }}>Area #{area.id} · {area.stations} station{area.stations !== 1 ? "s" : ""}</div>
              </div>
              <span className="badge badge-success" style={{ marginLeft: "auto" }}>Active</span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {area.cities.map(city => (
                <span key={city} className="badge badge-blue">{city}</span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
