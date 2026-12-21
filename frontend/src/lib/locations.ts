const cityCenters:Record<string,[number,number]>={
  Bengaluru:[12.9716,77.5946],'Navi Mumbai':[19.033,73.029],Mumbai:[19.076,72.8777],Thane:[19.2183,72.9781],
  'Kalyan-Dombivli':[19.21,73.11],'Mira-Bhayandar':[19.29,72.86],'Vasai-Virar':[19.42,72.82],
  Panvel:[18.99,73.12],Bhiwandi:[19.30,73.06],Ulhasnagar:[19.22,73.16],
  'Ambernath-Badlapur':[19.18,73.22],Palghar:[19.69,72.77],Raigad:[18.91,73.15],
  Pune:[18.5204,73.8567],Delhi:[28.6139,77.209],Gurugram:[28.4595,77.0266],Noida:[28.5355,77.391],
  Hyderabad:[17.385,78.4867],Chennai:[13.0827,80.2707],Kolkata:[22.5726,88.3639],Ahmedabad:[23.0225,72.5714],
  Jaipur:[26.9124,75.7873],Kochi:[9.9312,76.2673],Nagpur:[21.1458,79.0882],
}

export function cityCenter(city:string):[number,number]{return cityCenters[city]??[20.5937,78.9629]}
