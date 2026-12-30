fetch(index)
    .then(response => response.json())
    .then(songs => {
		
		//document.getElementById("list").innerHTML = 
		createSongList(columnNames, columns, songs);
       
    });


if ("serviceWorker" in navigator) {

navigator.serviceWorker.register("/songbook/sw.js")
    .then(reg => {
        console.log("Registered");
        console.log(reg);
        console.log("Scope:", reg.scope);

		if (navigator.serviceWorker.controller) {

                console.log("State:", navigator.serviceWorker.controller.state);

                navigator.serviceWorker.controller.onstatechange = () => {
                    console.log("NEW STATE:", navigator.serviceWorker.controller.state);
                };

            }
    })
    .catch(err => {
        console.error(err);
    });

}

navigator.serviceWorker.addEventListener("message", event => {

    if (event.data.type === "DOWNLOAD_FINISHED") {

        alert(`Offline verzia "${event.data.book}" bola úspešne uložená.`);

    }

	
if (event.data.type === "REFRESH_LIST_FINISHED") {

    alert("Zoznam piesní bol aktualizovaný");

    // Reload index page
    location.reload();

}

if (event.data.type === "REFRESH_LIST_FAILED") {

    alert("Obnova neúspešná (musíte byť online): " + event.data.message);

}
	

});

navigator.serviceWorker.ready.then(reg => {

    const messageChannel = new MessageChannel();

    messageChannel.port1.onmessage = (e) => {
        console.log("SW RESPONSE:", e.data);
    };

    reg.active.postMessage(
        { type: "TEST" },
        [messageChannel.port2]
    );

});




async function downloadOffline(book) {

    await navigator.serviceWorker.ready;

    navigator.serviceWorker.controller.postMessage({
        type: "DOWNLOAD_OFFLINE",
        book: book
    });

}


async function refreshSongList(book) {

    try {

        const reg = await navigator.serviceWorker.ready;

        reg.active.postMessage({
            type: "REFRESH_LIST",
            book: book
        });

        console.log("Refresh requested:", book);

    }
    catch (error) {

        alert("Refresh failed: " + error.message);

    }

}



function createSongList(paramsH, paramsD, index) {
  /*let list = "";*/
  var x = document.createElement("TABLE");
  x.setAttribute("id", "index");

  var thead = document.createElement("thead");
  var tbody = document.createElement("tbody");
  x.appendChild(thead);
  x.appendChild(tbody);

	// Create scrollable container
	var container = document.createElement("div");
	container.style.maxHeight = (screen.height - 200) + "px";
	container.style.overflowY = "auto";

	container.appendChild(x);
	
  document.body.appendChild(container);
    
  var row = document.createElement("TR");
  
  var cell = document.createElement("TH");
  var text = document.createTextNode("Názov");
  cell.appendChild(text);
  cell.onclick = () => sortTable(0);
  row.appendChild(cell);

  for (i=0; i<paramsH.length; i++) {
  let sort = i + 1; 
  var cell = document.createElement("TH");
  var text = document.createTextNode([paramsH[i]]);
  cell.appendChild(text);
  cell.onclick = () => sortTable(sort);
  row.appendChild(cell);

  }

  
  thead.appendChild(row);
  thead.style.position = "sticky";
  thead.style.top = "0";
  
  for (song in index) {
		
		var row = document.createElement("TR");
		
		var cell = document.createElement("TD");
		var a = document.createElement("a");
		var text = document.createTextNode(index[song].title);
		a.appendChild(text);
		a.title = "odkaz";
		a.href = "songs.html" + "?id=" + song;
		cell.appendChild(a);
		row.appendChild(cell);
		
		for (i=0; i<paramsD.length; i++) {
		
		var cell = document.createElement("TD");
		if (Array.isArray(index[song][paramsD[i]])) 
	  		{var text = document.createTextNode(index[song][paramsD[i]].join(", "))}
  		else
	  		{var text = document.createTextNode(index[song][paramsD[i]])};
		cell.appendChild(text);
		row.appendChild(cell);
		}		
		
		tbody.appendChild(row);
      }


}



function filterTable() {
	
  var input, filter, table, tr, td, i, txtValue;
  input = document.getElementById("filter");
  filter = input.value.toUpperCase();
  table = document.getElementById("index");
  tr = table.getElementsByTagName("tr");

  for (i = 0; i < tr.length; i++) {
	let all_columns = tr[i].getElementsByTagName("td");
	for(j=0; j<all_columns.length; j++){
	if (all_columns[j]){
		let column_value = all_columns[j].textContent || all_columns[j].innerText;
        column_value = column_value.toUpperCase();
        if(column_value.indexOf(filter) > -1){
            tr[i].style.display = "";
			break;
         } else {
           tr[i].style.display = "none"; 
		}
      }
    }       
  }
}



function sortTable(n) {
  var table, rows, switching, i, x, y, shouldSwitch, dir, switchcount = 0;
  table = document.getElementById("index");
  switching = true;
  //Set the sorting direction to ascending:
  dir = "asc"; 
  /*Make a loop that will continue until
  no switching has been done:*/
  while (switching) {
    //start by saying: no switching is done:
    switching = false;
    rows = table.rows;
    /*Loop through all table rows (except the
    first, which contains table headers):*/
    for (i = 1; i < (rows.length - 1); i++) {
      //start by saying there should be no switching:
      shouldSwitch = false;
      /*Get the two elements you want to compare,
      one from current row and one from the next:*/
      x = rows[i].getElementsByTagName("TD")[n];
      y = rows[i + 1].getElementsByTagName("TD")[n];
      /*check if the two rows should switch place,
      based on the direction, asc or desc:*/
      if (dir == "asc") {
        if (x.innerHTML.toLowerCase() > y.innerHTML.toLowerCase()) {
          //if so, mark as a switch and break the loop:
          shouldSwitch= true;
          break;
        }
      } else if (dir == "desc") {
        if (x.innerHTML.toLowerCase() < y.innerHTML.toLowerCase()) {
          //if so, mark as a switch and break the loop:
          shouldSwitch = true;
          break;
        }
      }
    }
    if (shouldSwitch) {
      /*If a switch has been marked, make the switch
      and mark that a switch has been done:*/
      rows[i].parentNode.insertBefore(rows[i + 1], rows[i]);
      switching = true;
      //Each time a switch is done, increase this count by 1:
      switchcount ++;      
    } else {
      /*If no switching has been done AND the direction is "asc",
      set the direction to "desc" and run the while loop again.*/
      if (switchcount == 0 && dir == "asc") {
        dir = "desc";
        switching = true;
      }
    }
  }
}
