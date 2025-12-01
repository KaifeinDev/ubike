export interface Station {
  id: number;
  name: string;
  area: string;
  latitude: number;
  longitude: number;
}

export interface StationWithSeats extends Station {
  current: number;
  prediction: number;
  status: string;
}
