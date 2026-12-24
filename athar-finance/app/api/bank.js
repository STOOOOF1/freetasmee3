// Demonstration only. Replace on a private deployment.
import {lessons} from '../course.js'
export const bank=lessons.flatMap(l=>[0,1].map(j=>{
 const amount=100*(l.i+2), rate=j?15:10, value=amount*rate/100
 return {l:l.i,u:l.u,q:'تمرين تجريبي. ما قيمة '+rate+'٪ من '+amount+' ريال؟',opts:[value,value+5,value-5,value+10].map(String)}
}))
