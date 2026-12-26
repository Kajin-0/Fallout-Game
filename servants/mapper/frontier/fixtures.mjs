// Material and light defaults shared by static and generated maps.
export const flat={solid:false,sight:false}
export const low={sight:false,channels:{shot:false,sound:.05,damage:false,light:.15,cover:.2}}
export const narrow={sight:false,channels:{shot:false,sound:.04,damage:false,light:.07,cover:.06}}
export const lamp=(strength=1,color='honey',radius=170,extra={})=>({lamp:{strength,color,radius,...extra}})
export const look=(label,examine)=>({label,examine})
export const light=(strength=.75,radius=192)=>lamp(strength,'honey',radius)
