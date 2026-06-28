import {getDistance} from "geolib"

export const isNearby = (loc1,loc2)=>{

 const distance = getDistance(

  {latitude:loc1.lat,longitude:loc1.lng},
  {latitude:loc2.lat,longitude:loc2.lng}

 )

 return distance < 500

}
