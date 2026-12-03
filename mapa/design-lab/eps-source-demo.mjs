// Synthetic fixture matching Work 2's published wire contract. Never shipped.
import {preliminarySourceProjection} from '../../backend/lib/eps-work2-source.mjs';
import {renderSourceView} from './eps-source-view.mjs';
const revision='2027-02-05T15:00:00Z';
const projection=preliminarySourceProjection({observedThrough:5,goal:{ok:true,goal:'fitness',revision},weeks:[{week:1,response:{ok:true,enabled:true,revision,data:{day:1,sessions:[1,0,1,0],habits:{daily:[1,0,0,0,0,0,0],steps:[0,4300,0,0,7500,0,0],stepSources:['manual','web-motion',null,null,'android-sensor',null,null],habitRecorded:[true,true,false,false,false,false,false],checkIn:0},loads:{}}}}],assessments:[{milestone:1,response:{ok:true,revision,data:{modality:'casa',metrics:{flex:'0',pla:'25'}}}}]});
renderSourceView(document.getElementById('eps-source-view'),projection);
