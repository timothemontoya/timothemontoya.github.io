/**
 * Orientation donnée par le visiteur à chaque modèle. Elle est conservée :
 * pas de retour à la position de départ, et on la retrouve en revenant sur le modèle.
 */
export type Pose = { yaw: number; pitch: number; touched: boolean };
export type Poses = Map<string, Pose>;

export const poseOf = (poses: Poses, slug: string) => {
  let p = poses.get(slug);
  if (!p) poses.set(slug, (p = { yaw: 0, pitch: 0, touched: false }));
  return p;
};
