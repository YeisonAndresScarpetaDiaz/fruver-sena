const ctx = document.getElementById("ventasFecha");
if (ctx) {
  new Chart(ctx, {
    type: "line",
    data: {
      labels: ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"],
      datasets: [{
        label: "Ventas",
        data: [200, 300, 250, 400, 500, 450, 600],
        borderColor: "#9D50BB",
        backgroundColor: "rgba(157,80,187,0.2)",
        fill: true
      }]
    },
    options: { responsive: true }
  });
}
