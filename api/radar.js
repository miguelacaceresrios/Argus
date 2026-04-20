import fetch from 'node-fetch';
import { ChartJSNodeCanvas } from 'chartjs-node-canvas';

export default async function handler(req, res) {
  const { username } = req.query;
  
  if (!username) {
    return res.status(400).send('Falta el parámetro username');
  }

  try {
    // Obtener repos del usuario
    const response = await fetch(`https://api.github.com/users/${username}/repos?per_page=100`);
    const repos = await response.json();
    
    // Contar lenguajes
    const langCount = {};
    repos.forEach(repo => {
      if (repo.language) {
        langCount[repo.language] = (langCount[repo.language] || 0) + 1;
      }
    });
    
    // Ordenar y tomar top 6
    const sorted = Object.entries(langCount).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const labels = sorted.map(item => item[0]);
    const data = sorted.map(item => item[1]);
    
    // Configurar el gráfico de radar
    const width = 600;
    const height = 600;
    const canvas = new ChartJSNodeCanvas({ width, height });
    
    const config = {
      type: 'radar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Repositorios por lenguaje',
          data: data,
          backgroundColor: 'rgba(255, 51, 51, 0.2)',
          borderColor: '#ff3333',
          pointBackgroundColor: '#ff3333',
          pointBorderColor: '#ffffff',
          pointHoverBackgroundColor: '#ffffff',
          pointHoverBorderColor: '#ff3333'
        }]
      },
      options: {
        scales: {
          r: {
            grid: { color: '#333333' },
            ticks: { color: '#ffffff', stepSize: 1 },
            pointLabels: { color: '#ffffff', font: { size: 12 } }
          }
        },
        plugins: {
          legend: { 
            labels: { color: '#ffffff', font: { size: 14 } }
          }
        },
        backgroundColor: '#1a1a1a'
      }
    };
    
    const image = await canvas.renderToBuffer(config);
    res.setHeader('Content-Type', 'image/png');
    res.send(image);
    
  } catch (error) {
    res.status(500).send('Error: ' + error.message);
  }
}