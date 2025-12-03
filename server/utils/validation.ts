export const isStation = (s: any): boolean => {
  return (
    s &&
    typeof s === "object" &&
    typeof s.id === "number" &&
    typeof s.name === "string" &&
    typeof s.area === "string" &&
    typeof s.latitude === "number" &&
    typeof s.longitude === "number"
  );
};

export const isEmployee = (e: any): boolean => {
  return (
    e &&
    typeof e === "object" &&
    typeof e.id === "number" &&
    (typeof e.name === "string" || typeof e.name === "undefined") &&
    (typeof e.available === "boolean" || typeof e.available === "undefined")
  );
};

export const isTask = (t: any): boolean => {
  t.id = parseInt(t.id);
  return (
    t &&
    typeof t === "object" &&
    typeof t.id === "number" &&
    isStation(t.from) &&
    isStation(t.to) &&
    (t.assignee === null || isEmployee(t.assignee))
  );
};
