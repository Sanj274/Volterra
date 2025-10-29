"""
Generate ML Pipeline Flowchart for Volterra Project
Creates a professional diagram showing the AI/ML pipeline
"""

import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch
import matplotlib.patches as patches

# Set up the figure
fig, ax = plt.subplots(figsize=(12, 16))
ax.set_xlim(0, 10)
ax.set_ylim(0, 20)
ax.axis('off')

# Define colors
box_color = '#2E86AB'  # Blue
text_color = 'white'
arrow_color = '#4CAF50'  # Green
bg_color = '#f5f5f5'

fig.patch.set_facecolor(bg_color)

# Box dimensions
box_width = 8
box_height = 2
x_center = 5
start_y = 18

# Define steps
steps = [
    {
        'title': '1. DATA COLLECTION',
        'items': [
            '• CSV files with real EV data',
            '• 1,000 battery charging sessions',
            '• 3,000 vehicle maintenance records'
        ]
    },
    {
        'title': '2. DATA PREPROCESSING',
        'items': [
            '• pandas: Data cleaning & filtering',
            '• StandardScaler: Normalization',
            '• train_test_split: 80/20 split'
        ]
    },
    {
        'title': '3. MODEL TRAINING',
        'items': [
            '• Linear Regression (Battery)',
            '• Random Forest (Maintenance)',
            '• 5-fold Cross-Validation'
        ]
    },
    {
        'title': '4. MODEL EVALUATION',
        'items': [
            '• R² Score calculation',
            '• RMSE & MAE metrics',
            '• Model comparison'
        ]
    },
    {
        'title': '5. VISUALIZATION',
        'items': [
            '• matplotlib: Plots & charts',
            '• seaborn: Heatmaps & correlations',
            '• PNG exports (300 DPI)'
        ]
    },
    {
        'title': '6. MODEL EXPORT',
        'items': [
            '• TypeScript config files',
            '• Coefficient extraction',
            '• Web app integration'
        ]
    },
    {
        'title': '7. CLIENT-SIDE INFERENCE',
        'items': [
            '• JavaScript/TypeScript functions',
            '• Real-time predictions in browser',
            '• No server-side ML required'
        ]
    }
]

# Function to create a box
def create_box(ax, x, y, width, height, title, items, color):
    # Create fancy box
    box = FancyBboxPatch(
        (x - width/2, y - height/2),
        width,
        height,
        boxstyle="round,pad=0.1",
        edgecolor='#333',
        facecolor=color,
        linewidth=2,
        zorder=2
    )
    ax.add_patch(box)
    
    # Add title
    ax.text(
        x, y + height/2 - 0.3,
        title,
        fontsize=13,
        fontweight='bold',
        color=text_color,
        ha='center',
        va='top',
        zorder=3
    )
    
    # Add items
    y_offset = y + height/2 - 0.7
    for item in items:
        ax.text(
            x - width/2 + 0.3, y_offset,
            item,
            fontsize=10,
            color=text_color,
            ha='left',
            va='top',
            zorder=3
        )
        y_offset -= 0.4

# Function to create arrow
def create_arrow(ax, x, y_start, y_end, color):
    arrow = FancyArrowPatch(
        (x, y_start),
        (x, y_end),
        arrowstyle='->,head_width=0.4,head_length=0.4',
        color=color,
        linewidth=3,
        zorder=1
    )
    ax.add_patch(arrow)

# Draw all steps
current_y = start_y
arrow_gap = 0.3

for i, step in enumerate(steps):
    # Alternate colors slightly for visual variety
    if i % 2 == 0:
        color = box_color
    else:
        color = '#1565C0'  # Slightly different blue
    
    # Create box
    create_box(ax, x_center, current_y, box_width, box_height, 
               step['title'], step['items'], color)
    
    # Create arrow to next box (if not last)
    if i < len(steps) - 1:
        arrow_start = current_y - box_height/2 - arrow_gap
        arrow_end = current_y - box_height/2 - box_height - arrow_gap
        create_arrow(ax, x_center, arrow_start, arrow_end, arrow_color)
    
    # Move to next position
    current_y -= (box_height + 1)

# Add title
ax.text(
    x_center, 19.5,
    'AI/ML PIPELINE - VOLTERRA',
    fontsize=18,
    fontweight='bold',
    color='#333',
    ha='center',
    va='center'
)

# Add subtitle
ax.text(
    x_center, 19,
    'Complete Machine Learning Workflow',
    fontsize=12,
    color='#666',
    ha='center',
    va='center',
    style='italic'
)

# Save the figure
plt.tight_layout()
plt.savefig('ml_pipeline_flowchart.png', dpi=300, bbox_inches='tight', 
            facecolor=bg_color, edgecolor='none')
print("SUCCESS: Flowchart saved as 'ml_pipeline_flowchart.png'")
plt.close()

print("\nImage Details:")
print("   - Resolution: 300 DPI (High Quality)")
print("   - Size: 12x16 inches")
print("   - Format: PNG with transparency support")
print("   - Location: ./ml_pipeline_flowchart.png")

