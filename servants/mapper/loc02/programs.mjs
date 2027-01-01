/** Parcel programs shared by the author, browser and qualification catalog.
 * Each article has a native working object and a named room. */
export const uses=Object.freeze({
  shack:['Shelter',['single','notch'],['bedding']],
  home:['Family home',['side','wing','rear'],['kitchen','bedroom']],
  compound:['Family compound',['branch','court','elbow','recess'],['receiving','pantry','kitchen','bedroom']],
  tenement:['Tenement',['attached','stagger','tee','fork'],['lobby','bunks','bedroom']],
  saloon:['Saloon',['fork','tee','stagger','attached'],['bar','casks','kitchen'],'casks'],
  shop:['Shop',['rear','wing','side'],['counter','stock'],'stock'],
  hotel:['Hotel',['branch','court','elbow','recess'],['reception','linen','kitchen','guest'],'linen'],
  'trading-post':['Trading post',['fork','tee','attached','stagger'],['counter','stock','records'],'stock'],
  workshop:['Repair workshop',['stagger','fork','tee','attached'],['bench','parts','office'],'parts'],
  warehouse:['Warehouse',['fork','attached','stagger','tee'],['dispatch','freight','records'],'freight'],
  garage:['Motor garage',['tee','fork','attached','stagger'],['bench','parts','dispatch'],'parts'],
  'mine-head':['Mine head',['attached','tee','fork','stagger'],['assay','freight','office'],'freight'],
  clinic:['Clinic',['fork','tee','stagger','attached'],['triage','drugs','ward'],'drugs'],
  sheriff:['Sheriff office',['tee','attached','fork','stagger'],['intake','evidence','office']],
  jail:['Jail',['stagger','attached','fork','tee'],['watch','cell','records']],
  'guard-post':['Guard post',['side','rear','wing'],['watch','armory']]
})
export const purposes=Object.freeze(Object.keys(uses))
export const restricted=Object.freeze({
  hotel:'linen',saloon:'casks',shop:'stock','trading-post':'stock',workshop:'parts',warehouse:'freight',
  garage:'parts','mine-head':'freight',clinic:'drugs',sheriff:'evidence',jail:'cell','guard-post':'armory'
})
