// For the game only. Local east/up/south in metres, Y values are contact
// heights. Median samples across the original deck at 1 m spacing, with
// the small survey seam and transient clutter excluded from the fit.
function strip(name,width,x0,z0,x1,z1,profile){
 return {name,width,points:profile.map(([z,y])=>[x0+(z-z0)*(x1-x0)/(z1-z0),y,z])};
}
export const roads=[
 strip('吐露港公路 · 大學站段',17.3,865.9,300,817.6,560,[
  [300,5.83],[340,5.82],[390,5.82],[409,5.83],[428,5.91],[450,6.04],
  [475,6.21],[498,6.36],[517,6.4],[536,6.34],[560,6.35]
 ]),
 strip('吐露港公路 · 運動場段',16,912,-24,913.8,172,[
  [-24,6.1],[5,6.13],[30,6.17],[55,6.13],[80,6.07],[104,6.08],
  [125,6.16],[152,6.25],[172,6.31]
 ]),
 {name:'百萬大道 · 步行區',width:14.2,points:[75,94,115,135,155,180,207,225,250].map(x=>[x,100.73,1])}
];
