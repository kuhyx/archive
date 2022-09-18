#version 330 core
out vec4 FragColor;
uniform vec1 ourColor;
void main()
{
   
   FragColor = (0.0f, ourColor, 0.0f, 1.0f);
}