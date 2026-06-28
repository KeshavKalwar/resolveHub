import {getDistance} from "geolib"

export const clusterComplaints = (complaints)=>{

 const clusters = []

 for(const complaint of complaints){

  let added = false

  for(const cluster of clusters){

   const distance = getDistance(

    {
     latitude:complaint.location.lat,
     longitude:complaint.location.lng
    },

    {
     latitude:cluster.center.lat,
     longitude:cluster.center.lng
    }

   )

   if(distance < 300){

    cluster.points.push(complaint)
    added = true

   }

  }

  if(!added){

   clusters.push({
    center:complaint.location,
    points:[complaint]
   })

  }

 }

 return clusters

}
