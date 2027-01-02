// Keep the photographed angle when a workshop model is reopened.
export function previewPose(id,bare){
 const index = Number(id.slice(-2)) - 1
 const signed = [1, -1, 1, -1, 1, 1, -1, -1][index % 8]
 const angle = signed * [0.24, 0.16, 0.38, 0.27, 0.33][index % 5]
 const az = bare ? angle * 1.45 : angle
 const elev = (bare ? 0.59 : 0.46) + [0.00, 0.04, -0.04, 0.02][index % 4]
 const roll = -signed * [0.16, 0.1, 0.2, 0.14, 0.08][index % 5]
 // Keep both shoulders visible on split shanks and the tips visible on pointed cuts.
 const poses = {
   'essential-02': [-0.2, 0.53, 0.1], 'essential-04': [0.01, 0.53, -0.04],
   'essential-08': [0.14, 0.45, -0.08], 'essential-14': [0.13, 0.4, -0.04],
   'essential-16': [-0.22, 0.5, 0.13], 'essential-20': [-0.14, 0.49, 0.12],
   'signature-05': [-0.22, 0.49, 0.12], 'signature-12': [-0.24, 0.5, 0.12],
   'signature-16': [0.02, 0.4, -0.05], 'signature-20': [-0.2, 0.51, 0.1],
   'ceremony-01': [0.15, 0.45, -0.09], 'ceremony-03': [-0.18, 0.39, 0.05],
   'ceremony-07': [-0.22, 0.5, 0.12], 'ceremony-10': [0.15, 0.45, -0.09],
   'ceremony-12': [-0.18, 0.39, 0.05], 'ceremony-13': [0.13, 0.38, -0.05],
   'ceremony-14': [0.15, 0.45, -0.09], 'ceremony-19': [-0.18, 0.39, 0.05],
   'ceremony-20': [0.13, 0.38, -0.05]
 }
 const [yaw, pitch, tilt] = poses[id] || [az, elev, roll]
 return {az:yaw,elev:pitch,roll:tilt}
}
