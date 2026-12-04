import test from 'node:test';
import assert from 'node:assert/strict';
import {awardDeliveryWindow,awardDeliveryProjection} from '../lib/eps-award-delivery.mjs';
import {createTrackingPlan} from '../lib/eps-tracking.mjs';
const scope={editionId:'ELESFIT_90',cohortId:'ene27',uid:'qa'};
const context={...scope,subjectUid:'qa',actorUid:'qa',permission:'eps:self'};
const record={...scope,accountActive:true,enrollmentApproved:true,rankingConsent:true,snapshotRef:'private-snapshot',planRevision:'p1',startDate:'2027-02-01',throughDay:90,plan:createTrackingPlan({trainingDays:[1,8]}),events:[],goals:[],observations:[],evaluations:[],measurements:[],workouts:[],activity:[],evidence:[]};
const grant={...scope,assetId:'champion',kind:'recognition',current:true,approved:true,snapshotRef:'private-snapshot',approvalRef:'private-approval',ruleRef:'reviewed-rule',criteriaConfirmed:true,releaseCurrent:true,releaseStatus:'published',releaseRef:'private-release'};
const certificate={...scope,assetId:'champion',current:true,snapshotRef:record.snapshotRef,releaseRef:grant.releaseRef,approvalRef:'private-certificate-approval',status:'issued',certificateNumber:'EF-E01-0001',documentRef:'private-file'};
const delivery={...scope,assetId:'champion',current:true,snapshotRef:record.snapshotRef,releaseRef:grant.releaseRef,approvalRef:'private-shipping-approval',catalogApproved:true,status:'awaiting-details',address:'private-address'};
const now=new Date('2027-05-24T03:00:00Z');const args={context,record,now,grants:[grant],documents:[certificate],fulfillment:[delivery]};
test('calendar reflects inclusive Argentina deadlines and refuses an unconfigured edition',()=>{
  const at=s=>awardDeliveryWindow({...scope,now:new Date(s)});
  assert.equal(at('2027-05-24T02:59:59Z').digitalAvailable,false);assert.equal(at('2027-05-24T03:00:00Z').digitalAvailable,true);
  assert.equal(at('2027-06-01T02:59:59Z').shippingDetailsWindow,true);assert.equal(at('2027-06-01T03:00:00Z').shippingDetailsWindow,false);
  assert.equal(at('2027-06-24T02:59:59Z').physicalDeadlinePassed,false);assert.equal(at('2027-06-24T03:00:00Z').physicalDeadlinePassed,true);
  assert.throws(()=>awardDeliveryWindow({...scope,cohortId:'abr27',now}));
});
test('certificate number shown to authorized self only for current issued document and release',()=>{
  const p=awardDeliveryProjection(args);assert.deepEqual(p.digital,[{assetId:'champion',certificate:{state:'available',number:'EF-E01-0001',officiallyIssued:true}}]);
  assert.doesNotMatch(JSON.stringify(p),/private-|"qa"/);assert.equal(p.official,false);
  assert.deepEqual(awardDeliveryProjection({...args,now:new Date('2027-05-23T03:00:00Z')}).digital,[]);
  assert.equal(awardDeliveryProjection({...args,documents:[{...certificate,snapshotRef:'stale'}]}).digital[0].certificate.state,'pending-issuance');
  assert.deepEqual(awardDeliveryProjection({...args,grants:[{...grant,releaseStatus:'draft'}]}).digital,[]);
  assert.deepEqual(awardDeliveryProjection({...args,record:{...record,rankingConsent:false}}).digital,[]);
  assert.throws(()=>awardDeliveryProjection({...args,context:{...context,actorUid:'other'}}));
});
test('physical delivery deadline does not automatically forfeit an award or expose addresses',()=>{
  assert.equal(awardDeliveryProjection(args).physical[0].state,'awaiting-details');
  assert.equal(awardDeliveryProjection({...args,now:new Date('2027-06-01T03:00:00Z')}).physical[0].state,'manual-follow-up');
  assert.deepEqual(awardDeliveryProjection({...args,now:new Date('2027-06-24T03:00:00Z'),fulfillment:[{...delivery,status:'dispatched'}]}).physical,[{assetId:'champion',state:'dispatched',deadlinePassed:true}]);
  assert.equal(awardDeliveryProjection({...args,fulfillment:[]}).physical[0].state,'pending-confirmation');
  assert.throws(()=>awardDeliveryProjection({...args,fulfillment:[{...delivery,cohortId:'other'}]}));
});
