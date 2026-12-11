/** A subway car drawn in CSS: silver body, line-colour band, windows, doors and an LED destination sign. */
export function TrainCar({ color, dest, big, lead }: { color: string; dest?: string; big?: boolean; lead?: boolean }) {
  return (
    <div className={`car${big ? " car-big" : ""}${lead ? " car-lead" : ""}`} style={{ ["--c" as string]: color }}>
      <div className="car-led">{dest}</div>
      <div className="car-wins">
        <i /><b /><i /><i /><b /><i />
      </div>
      <div className="car-band" />
      <div className="car-skirt"><u /><u /></div>
    </div>
  );
}
